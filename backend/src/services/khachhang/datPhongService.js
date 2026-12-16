// src/services/khachhang/datPhongService.js
const db = require('../../config/db');
const DatPhongModel = require('../../models/khachhang/datPhongModel');
const PhiSanModel = require('../../models/shared/phiSanModel');
const { AppError } = require('../../shared/errors/AppError');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');
const { chonDongGia } = require('../../shared/utils/lichGiaCongKhai');
const { giaKhachTra } = require('../../shared/utils/giaKhachTra');
const { tranPhong } = require('../../shared/utils/tonPhong');
const { buildMeta } = require('../../shared/utils/paging');
const ThanhToanService = require('./thanhToanService');
const { GIU_CHO_PHUT, TTD_DA_DAT } = require('../../shared/constants/thanhToan');
const {
  toNumber,
  formatVnDate,
  toDonItem,
  toDonChiTiet,
} = require('../../shared/utils/donDatPhong');

const PREFIX_HOA_DON = 'HD';
const PAD_HOA_DON = 8; // hoadonkhachsan.hdks_ma varchar(10) ⇒ "HD" + 8 chữ số

const DatPhongService = {
  /**
   * Đặt phòng + dịch vụ trong **một** transaction (UC-KH-DATPHONG-03).
   *
   * Thứ tự: kiểm phòng công khai → đọc giá/dịch vụ → trừ tồn phòng + dịch vụ (UPSERT có
   * điều kiện, hết chỗ ⇒ `409`) → sinh mã đơn → ghi hoá đơn + 2 bảng chi tiết + `TTD01`.
   * Lỗi ở bất kỳ bước nào ⇒ rollback, **không** còn tồn bị trừ dở.
   *
   * @param {string} khMa `req.auth.id`
   * @param {object} body dữ liệu đã qua `validateTaoDon`
   */
  taoDon: async (khMa, body) => {
    const client = await db.connect();
    let hdksMa = null;
    let committed = false;

    try {
      await client.query('BEGIN');

      const phong = await DatPhongModel.findPhongDeDat(body.phong_ma, client);
      if (!phong) throw AppError.notFound('Không tìm thấy phòng');

      const ngayDat = [...body.phong, ...body.dichVu].map((item) => item.ngay);
      const tuNgay = ngayDat.reduce((min, ngay) => (ngay < min ? ngay : min));
      const denNgay = ngayDat.reduce((max, ngay) => (ngay > max ? ngay : max));

      const kgMaList = [...new Set(body.phong.map((item) => item.kg_ma))];
      const dvksMaList = [...new Set(body.dichVu.map((item) => item.dvks_ma))];

      const [giaRows, khungGioRows, dichVuRows] = await Promise.all([
        DatPhongModel.getGiaTheoKhoang(phong.phong_ma, tuNgay, denNgay, client),
        DatPhongModel.getKhungGioCuaKhachSan(phong.ks_ma, kgMaList, client),
        DatPhongModel.getDichVuDeDat(phong.khu_ma, dvksMaList, client),
      ]);

      const kgTheoMa = new Map(khungGioRows.map((row) => [row.kg_ma, row]));
      const dvTheoMa = new Map(dichVuRows.map((row) => [row.dvks_ma, row]));

      for (const item of body.dichVu) {
        if (!dvTheoMa.has(item.dvks_ma)) {
          throw AppError.validation([
            { field: 'dichVu', message: 'Dịch vụ không thuộc khu của phòng' },
          ]);
        }
      }

      // % phí sàn theo ngành: một lượt cho ngành phòng và ngành của từng dịch vụ (PERF-07).
      const phiTheoNganh = await PhiSanModel.getTheoNganh([
        phong.ndv_ma,
        ...dichVuRows.map((row) => row.ndv_ma),
      ]);
      const phiPhong = phiTheoNganh.get(phong.ndv_ma) ?? 0;

      // ===== Phòng: trừ tồn theo (phòng, khung giờ, ngày) =====
      const dongPhong = [];
      for (const item of body.phong) {
        const kg = kgTheoMa.get(item.kg_ma);
        if (!kg) {
          throw AppError.validation([
            { field: 'phong', message: 'Khung giờ không thuộc khách sạn của phòng' },
          ]);
        }

        const dongGia = chonDongGia(giaRows, item.kg_ma, item.ngay);
        if (!dongGia) {
          throw AppError.validation([
            {
              field: 'phong',
              message: `Ngày ${formatVnDate(item.ngay)} khung giờ ${kg.kg_ten} chưa có giá`,
            },
          ]);
        }

        const daTang = await DatPhongModel.tangTonPhong(client, {
          phongMa: phong.phong_ma,
          kgMa: item.kg_ma,
          ngay: item.ngay,
          soLuong: item.soLuong,
          tran: tranPhong(dongGia.so_luong),
        });
        if (!daTang) {
          throw new AppError(
            'CONFLICT',
            409,
            `Ngày ${formatVnDate(item.ngay)} khung giờ ${kg.kg_ten} đã hết phòng`
          );
        }

        const giaGoc = toNumber(dongGia.gp_giathue);
        if (giaGoc === null || giaGoc <= 0) {
          throw AppError.validation([
            { field: 'phong', message: `Khung giờ ${kg.kg_ten} chưa có giá hợp lệ` },
          ]);
        }

        const dongia = giaKhachTra(giaGoc, phiPhong) ?? giaGoc;
        dongPhong.push({
          phong_ma: phong.phong_ma,
          kg_ma: item.kg_ma,
          ngay: item.ngay,
          so_luong: item.soLuong,
          dongia,
          giathue: Math.round(giaGoc),
          thanh_tien: dongia * item.soLuong,
        });
      }

      // ===== Dịch vụ: trần 0 = không giới hạn (không ghi tồn) =====
      const dongDichVu = [];
      for (const item of body.dichVu) {
        const dv = dvTheoMa.get(item.dvks_ma);
        const giaGoc = toNumber(dv.gia);
        if (giaGoc === null || giaGoc <= 0) {
          throw AppError.validation([
            { field: 'dichVu', message: `Dịch vụ ${dv.dvks_ten} chưa có giá` },
          ]);
        }

        const cap = Math.max(0, Math.trunc(Number(dv.cap) || 0));
        if (cap > 0) {
          const conLai = await DatPhongModel.truTonDichVu(client, {
            dvksMa: item.dvks_ma,
            ngay: item.ngay,
            soLuong: item.soLuong,
            cap,
          });
          if (!conLai) {
            throw new AppError(
              'CONFLICT',
              409,
              `Dịch vụ ${dv.dvks_ten} ngày ${formatVnDate(item.ngay)} đã hết suất`
            );
          }
        }

        const dongia = giaKhachTra(giaGoc, phiTheoNganh.get(dv.ndv_ma) ?? 0) ?? giaGoc;
        dongDichVu.push({
          dvks_ma: item.dvks_ma,
          ngay: item.ngay,
          so_luong: item.soLuong,
          dongia,
          giathue: Math.round(giaGoc),
          thanh_tien: dongia * item.soLuong,
        });
      }

      const tongTienPhong = dongPhong.reduce((tong, dong) => tong + dong.thanh_tien, 0);
      const tongTienDichVu = dongDichVu.reduce((tong, dong) => tong + dong.thanh_tien, 0);

      // Phí sàn = tổng chênh lệch khách trả - khách sạn nhận (đã gồm phí từng ngành).
      // Không lưu %: snapshot số tiền để sàn đối soát được kể cả khi % thay đổi sau này.
      const phiSan = [...dongPhong, ...dongDichVu].reduce(
        (tong, dong) => tong + dong.so_luong * (dong.dongia - dong.giathue),
        0
      );

      hdksMa = await nextCodeWithLock(
        client,
        PREFIX_HOA_DON,
        'hoadonkhachsan',
        'hdks_ma',
        PAD_HOA_DON
      );

      await DatPhongModel.insertHoaDon(client, {
        hdks_ma: hdksMa,
        ks_ma: phong.ks_ma,
        kh_ma: khMa,
        ten_khach: body.tenKhach,
        sdt: body.sdt,
        email: body.email,
        ghi_chu: body.ghiChu,
        tong_tien_phong: tongTienPhong,
        tong_tien_dich_vu: tongTienDichVu,
        tong_tien_thanh_toan: tongTienPhong + tongTienDichVu,
        phi_san: phiSan,
        giu_cho_phut: GIU_CHO_PHUT,
      });

      for (const dong of dongPhong) {
        await DatPhongModel.insertChiTietPhong(client, { hdks_ma: hdksMa, ...dong });
      }
      for (const dong of dongDichVu) {
        await DatPhongModel.insertChiTietDichVu(client, { hdks_ma: hdksMa, ...dong });
      }

      await DatPhongModel.insertTrangThai(client, {
        hdksMa,
        ttdMa: TTD_DA_DAT,
        ghiChu: 'Khách đặt trực tuyến',
      });

      await client.query('COMMIT');
      committed = true;
    } catch (error) {
      if (!committed) await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    return DatPhongService.getChiTietCuaKhach(khMa, hdksMa);
  },

  /** Danh sách đơn của khách đang đăng nhập (phân trang phía server). */
  getDonCuaToi: async (khMa, query) => {
    // Quét trước để đơn quá hạn biến mất khỏi danh sách và tồn được hoàn (UC-KH-THANHTOAN-01).
    await ThanhToanService.quetDonQuaHan();

    const [items, total] = await Promise.all([
      DatPhongModel.listDon({
        khMa,
        limit: query.limit,
        offset: query.offset,
        ttd: null,
        q: null,
      }),
      DatPhongModel.countDon({ khMa, ttd: null, q: null }),
    ]);

    return { items: items.map(toDonItem), meta: buildMeta(query, total) };
  },

  /** Chi tiết đơn của **chính** khách đang đăng nhập; đơn của khách khác ⇒ `404`. */
  getChiTietCuaKhach: async (khMa, hdksMa) => {
    await ThanhToanService.quetDonQuaHan();

    const don = await DatPhongModel.getChiTietDayDu(hdksMa);
    if (!don || don.dau.kh_ma !== khMa) {
      throw AppError.notFound('Không tìm thấy đơn');
    }
    return toDonChiTiet(don, { anThongTinNoiBo: true });
  },
};

module.exports = DatPhongService;
