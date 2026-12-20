// src/services/khachhang/datPhongService.js
const db = require('../../config/db');
const DatPhongModel = require('../../models/khachhang/datPhongModel');
const PhiSanModel = require('../../models/shared/phiSanModel');
const PhongDaDatModel = require('../../models/shared/phongDaDatModel');
const { AppError } = require('../../shared/errors/AppError');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');
const { chonDongGia } = require('../../shared/utils/lichGiaCongKhai');
const { giaKhachTra } = require('../../shared/utils/giaKhachTra');
const { tranBanThucTe } = require('../../shared/utils/tonPhong');
const { chonPhongVatLy } = require('../../shared/utils/chonPhongVatLy');
const { chongNhau } = require('../../shared/utils/khungGioChongNhau');
const { ngayDichVuKhongHopLe } = require('../../shared/utils/ngayDichVu');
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

/**
 * Chọn **phòng vật lý** cho đơn (UC-KS-TRACUU-01, TON-03..TON-08).
 *
 * Gồm 3 bước, tất cả chỉ đọc trong transaction đang mở:
 * 1. Đếm phòng vật lý đã lấy sẵn ở `taoDon` (dùng chung cho cả việc kẹp trần bán); nhóm
 *    chưa có phòng vật lý nào ⇒ `409`.
 * 2. Chặn giao giờ giữa hai khung giờ của chính đơn (cùng phòng không phục vụ 2 khung
 *    giao nhau), loại phòng đang vô hiệu **đúng (khung giờ, ngày)** (`VH-09`) và dựng hàm
 *    `biChiem` cho các dòng gán đã có (TON-07, TON-08).
 * 3. Gọi quy tắc thuần `chonPhongVatLy` (lâu chưa dùng + kề) — thiếu phòng ⇒ `409`.
 *
 * Chốt 17/12/2026: bảng giá khai **vượt** số phòng vật lý không còn chặn ở đây — `taoDon`
 * đã kẹp trần bán (`tranBanThucTe`) nên số suất gửi xuống luôn `<=` số phòng vật lý.
 *
 * @param {object} client client trong transaction
 * @param {object} input
 * @param {{phong_ma:string, phong_ten:string, ks_ma:string}} input.phongBan phòng bán được
 * @param {Array<{kg_ma:string, ngay:string, so_luong:number}>} input.dongGoc
 *   các dòng phòng của đơn (mỗi dòng = khung giờ × ngày × số suất)
 * @param {Array<object>} input.phongVatLy danh sách phòng vật lý của nhóm (đã truy vấn)
 * @param {Set<string>} [input.khoaVoHieu] tập `phong_ma|kg_ma|ngay` đang vô hiệu
 * @returns {Promise<Array<{phong_ma:string, phong_so:string|null, tang_stt:string|null}>>}
 */
async function chonPhongChoDon(client, { phongBan, dongGoc, phongVatLy = [], khoaVoHieu = new Set() }) {
  const soPhongVatLy = phongVatLy.length;

  if (!soPhongVatLy) {
    throw new AppError(
      'CONFLICT',
      409,
      `Phòng ${phongBan.phong_ten} không còn phòng vật lý nào bán được trong các ngày đã chọn. Vui lòng thêm phòng con hoặc mở lại phòng đang bị vô hiệu.`
    );
  }

  const khungGioRows = await DatPhongModel.getTatCaKhungGio(phongBan.ks_ma, client);
  const kgTheoMa = new Map(khungGioRows.map((kg) => [kg.kg_ma, kg]));

  // Một suất giữ cùng một phòng cho mọi ngày/khung giờ (TON-04) ⇒ hai khung giờ giao nhau
  // trong cùng đơn không thể xếp cùng phòng.
  for (let i = 0; i < dongGoc.length; i += 1) {
    for (let j = i + 1; j < dongGoc.length; j += 1) {
      if (dongGoc[i].ngay !== dongGoc[j].ngay) continue;
      if (dongGoc[i].kg_ma === dongGoc[j].kg_ma) continue;

      const mot = kgTheoMa.get(dongGoc[i].kg_ma);
      const hai = kgTheoMa.get(dongGoc[j].kg_ma);
      if (mot && hai && chongNhau(mot, hai)) {
        throw new AppError(
          'CONFLICT',
          409,
          `Ngày ${formatVnDate(dongGoc[i].ngay)} khung giờ ${mot.kg_ten} và ${hai.kg_ten} giao nhau nên không thể xếp cùng phòng.`
        );
      }
    }
  }

  const danhSachPhong = phongVatLy.map((phong) => phong.phong_ma);
  const ngayList = [...new Set(dongGoc.map((dong) => dong.ngay))];

  const [daGanRows, lichSuRows] = await Promise.all([
    PhongDaDatModel.getDaGanTheoNgay(client, { phongMaList: danhSachPhong, ngayList }),
    PhongDaDatModel.getLichSuDung(client, danhSachPhong),
  ]);

  // "phong_ma|ngay" → các khung giờ đã bị chiếm trong ngày đó.
  const daGanTheoNgay = new Map();
  for (const row of daGanRows) {
    const khoa = `${row.phong_ma}|${row.ngay}`;
    const ds = daGanTheoNgay.get(khoa) || [];
    ds.push(row.kg_ma);
    daGanTheoNgay.set(khoa, ds);
  }

  const lichSu = new Map(lichSuRows.map((row) => [row.phong_ma, row.lan_cuoi]));

  /** Phòng đã bị chiếm, bị vô hiệu đúng ô, hoặc bị giao giờ với bất kỳ dòng nào của đơn. */
  const biChiem = (phong) =>
    dongGoc.some((dong) => {
      // `VH-09`: vô hiệu theo khung giờ — phòng chỉ bị loại khỏi đúng ô đang nghỉ.
      if (khoaVoHieu.has(`${phong.phong_ma}|${dong.kg_ma}|${dong.ngay}`)) return true;

      const daCo = daGanTheoNgay.get(`${phong.phong_ma}|${dong.ngay}`) || [];
      if (daCo.includes(dong.kg_ma)) return true;

      const moi = kgTheoMa.get(dong.kg_ma);
      return daCo.some((kgMaCu) => {
        const cu = kgTheoMa.get(kgMaCu);
        return Boolean(cu && moi && chongNhau(cu, moi));
      });
    });

  const soLuongCan = Math.max(...dongGoc.map((dong) => dong.so_luong));
  const chon = chonPhongVatLy({
    danhSach: phongVatLy,
    soLuong: soLuongCan,
    lichSu,
    biChiem,
  });

  if (!chon) {
    const dau = dongGoc[0];
    const kg = kgTheoMa.get(dau.kg_ma);
    throw new AppError(
      'CONFLICT',
      409,
      `Ngày ${formatVnDate(dau.ngay)} khung giờ ${kg?.kg_ten ?? dau.kg_ma} đã hết phòng`
    );
  }

  return chon;
}

/**
 * Dựng dòng gán `phong_da_dat`: mỗi dòng đơn cần `so_luong` suất, suất thứ `n` dùng đúng
 * phòng thứ `n` ở **mọi** ngày/khung giờ (TON-04, TON-06).
 */
function dungDongGan({ dongGoc, chonPhong, hdksMa }) {
  const dongGan = [];
  for (const dong of dongGoc) {
    for (let donVi = 1; donVi <= dong.so_luong; donVi += 1) {
      dongGan.push({
        phong_ma: chonPhong[donVi - 1].phong_ma,
        kg_ma: dong.kg_ma,
        pdd_ngay: dong.ngay,
        hdks_ma: hdksMa,
        pdd_donvi: donVi,
      });
    }
  }
  return dongGan;
}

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

      // Luật L5 (chốt 17/12/2026, siết lại 18/12/2026): dịch vụ chỉ mua cho **đúng ngày**
      // khách đã thuê phòng — đơn qua đêm **không** mở thêm ngày trả phòng. Kiểm trước khi
      // trừ tồn để lỗi `422` không để lại tồn bị trừ dở.
      const ngaySai = ngayDichVuKhongHopLe({
        phong: body.phong,
        dichVu: body.dichVu,
      });
      if (ngaySai.length) {
        throw AppError.validation(
          ngaySai.map((item) => ({
            field: `dichVu[${item.index}].ngay`,
            message: `Ngày ${formatVnDate(item.ngay)} chưa có khung giờ phòng — chọn khung giờ phòng ngày này trước hoặc bỏ dịch vụ`,
          }))
        );
      }

      // Phòng vật lý của nhóm: **một** truy vấn cho cả gán phòng, cộng **một** truy vấn các cặp
      // (phòng, khung giờ, ngày) đang vô hiệu. `VH-09`: vô hiệu theo ô — trần bán và bước gán
      // phòng đều xét đúng khung giờ, không loại cả phòng khỏi mọi khung giờ.
      const capPhong = [...new Map(
        body.phong.map((item) => [`${item.kg_ma}|${item.ngay}`, { kg_ma: item.kg_ma, ngay: item.ngay }])
      ).values()];
      const phongVatLy = await PhongDaDatModel.getPhongVatLyTheoPhongBan(
        client,
        [phong.phong_ma]
      );
      const voHieuRows = await PhongDaDatModel.getVoHieuTheoCap(
        client,
        [phong.phong_ma],
        capPhong
      );

      const tongPhongVatLy = phongVatLy.length;
      const khoaVoHieu = new Set(
        voHieuRows.map((row) => `${row.phong_ma}|${row.kg_ma}|${row.ngay}`)
      );
      // Số phòng mở bán theo **cặp (khung giờ, ngày)** — cùng nguồn với `con_lai` bên màn khách.
      const soMoBanTheoCap = new Map();
      for (const cap of capPhong) {
        const soVoHieu = phongVatLy.reduce(
          (tong, phongItem) =>
            tong +
            (khoaVoHieu.has(`${phongItem.phong_ma}|${cap.kg_ma}|${cap.ngay}`) ? 1 : 0),
          0
        );
        soMoBanTheoCap.set(`${cap.kg_ma}|${cap.ngay}`, tongPhongVatLy - soVoHieu);
      }

      // % phí sàn theo ngành: một lượt cho ngành phòng và ngành của từng dịch vụ (PERF-07).
      const phiTheoNganh = await PhiSanModel.getTheoNganh([
        phong.ndv_ma,
        ...dichVuRows.map((row) => row.ndv_ma),
      ]);
      const phiPhong = phiTheoNganh.get(phong.ndv_ma) ?? 0;

      // ===== Phòng: trừ tồn theo (phòng, khung giờ, ngày) =====
      const dongPhong = [];
      const dongPhongGoc = [];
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
          // `VH-09`: trần kẹp theo số phòng **đang mở bán của đúng khung giờ + ngày**.
          tran: tranBanThucTe(
            dongGia.so_luong,
            soMoBanTheoCap.get(`${item.kg_ma}|${item.ngay}`) ?? tongPhongVatLy,
            tongPhongVatLy
          ),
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
        dongPhongGoc.push({
          kg_ma: item.kg_ma,
          ngay: item.ngay,
          so_luong: item.soLuong,
        });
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

      // ===== Gán phòng VẬT LÝ: phải đủ cho **cả** đơn, thiếu ⇒ 409 + rollback (TON-04) =====
      const chonPhong = await chonPhongChoDon(client, {
        phongBan: phong,
        dongGoc: dongPhongGoc,
        phongVatLy,
        khoaVoHieu,
      });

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

      // ===== Ghi dòng gán phòng vật lý trong **cùng** transaction (TON-06, TON-07) =====
      // Trùng ô với đơn khác (PK `phong_da_dat`) ⇒ 23505: báo 409 thân thiện thay vì
      // "Dữ liệu đã tồn tại" chung chung.
      try {
        await PhongDaDatModel.insertNhieu(
          client,
          dungDongGan({ dongGoc: dongPhongGoc, chonPhong, hdksMa })
        );
      } catch (error) {
        if (error?.code === '23505') {
          throw new AppError(
            'CONFLICT',
            409,
            'Phòng vừa được đơn khác giữ, vui lòng chọn lại'
          );
        }
        throw error;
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

  /** Danh sách đơn của khách đang đăng nhập (phân trang + lọc trạng thái phía server). */
  getDonCuaToi: async (khMa, query) => {
    // Quét trước để đơn quá hạn biến mất khỏi danh sách, tồn được hoàn và đơn đã qua ngày
    // được ghi `TTD03 Hoàn thành` (UC-KH-THANHTOAN-01, DH-04).
    await ThanhToanService.quetDonQuaHan();

    const [items, total] = await Promise.all([
      DatPhongModel.listDon({
        khMa,
        limit: query.limit,
        offset: query.offset,
        ttd: query.ttd,
        q: null,
      }),
      DatPhongModel.countDon({ khMa, ttd: query.ttd, q: null }),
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
