// src/services/khachsan/tonPhongKSService.js
const TonPhongKSModel = require('../../models/khachsan/tonPhongKSModel');
const TonDichVuModel = require('../../models/shared/tonDichVuModel');
const ThanhToanService = require('../khachhang/thanhToanService');
const { AppError } = require('../../shared/errors/AppError');
const { buildMeta, chiaTrangTheoNhom } = require('../../shared/utils/paging');
const { dsNgay } = require('../../shared/utils/lichGiaCongKhai');
const { formatDateOnly } = require('../../shared/utils/dateOnly');
const { buildTonTheoNgay, gomTonTheoDichVu } = require('../../shared/utils/tonDichVu');
const { trangThaiO, trangThaiNhan, phutQuaGio } = require('../../shared/utils/tonPhong');
const {
  TRANG_THAI_CUA_SO,
  trangThaiCuaSo,
  toKhachItem,
} = require('../../shared/utils/checkin');
const {
  TT_DA_THANH_TOAN,
  TRANG_THAI_NHAN,
} = require('../../shared/constants/traCuuPhong');

/**
 * Màn "Tra cứu phòng trống" của khách sạn (UC-KS-TRACUU-01, UC-KS-VOHIEU-01).
 * Tra cứu là **chỉ đọc**: không đặt hộ, không sửa đơn/bảng giá (TON-19). Thao tác ghi duy
 * nhất ngoài luồng đặt/huỷ đơn là **vô hiệu / mở lại phòng** (`VH-01..VH-12`) — theo từng
 * khung giờ hoặc cả phòng — đi qua `PhongVohieuService`; lưới chỉ hiển thị trạng thái và nút
 * gọi endpoint đó.
 *
 * `TON-31`: lọc theo **SĐT khách đặt** (`sdt`) — chỉ phòng của đơn trong đúng ngày đang xem;
 * ngày đó không có phòng nào khớp thì `meta.ngay_co_don` gợi ý ngày khác có đơn của khách.
 */

/** Khung giờ → payload hiển thị cột lưới. */
function moTaKhungGio(kg) {
  const vao = String(kg.kg_checkin || '');
  const ra = String(kg.kg_checkout || '');
  return {
    kg_ma: kg.kg_ma,
    kg_ten: kg.kg_ten,
    gio: `${kg.gio_vao}–${kg.gio_ra}`,
    // Qua đêm = giờ trả ≤ giờ nhận, hoặc bằng nhau (24 giờ) — cùng quy ước `khungGioChongNhau`.
    qua_dem: Boolean(vao && ra) && ra <= vao,
  };
}

const TonPhongKSService = {
  /**
   * Lưới phòng vật lý × khung giờ của **một** ngày + thẻ tổng quan + phân trang server.
   *
   * @param {string} ksMa mã khách sạn từ token (`getHotelId`) — BE-AUTH-10
   * @param {object} query kết quả `validateLuoiQuery`
   */
  getLuoi: async (ksMa, query) => {
    // Đơn quá hạn phải nhả phòng trước khi đọc (TON-11); lỗi quét không làm hỏng trang.
    await ThanhToanService.quetDonQuaHan();

    const bayGio = new Date();
    const ngay = query.ngay || formatDateOnly(bayGio);
    const boLoc = { ...query, ngay };

    const [khungGioRows, nhomLoc, tongQuan, canhBao] = await Promise.all([
      TonPhongKSModel.getKhungGio(ksMa),
      TonPhongKSModel.getNhomLoc(ksMa, boLoc),
      TonPhongKSModel.getTongQuan(ksMa, boLoc),
      TonPhongKSModel.getCanhBao(ksMa, ngay),
    ]);

    // `TON-31`: khách có SĐT nhưng **ngày đang xem** không có phòng nào của khách ⇒ gợi ý
    // các ngày khác có đơn. Chỉ hỏi thêm khi thật cần nên đường bình thường không tốn query.
    const ngayCoDon =
      query.sdt && nhomLoc.length === 0
        ? await TonPhongKSModel.getNgayCoDon({ ksMa, sdt: query.sdt, ngay })
        : [];

    // Phân trang theo **nhóm phòng** — `TON-29`: trang nhận các nhóm liên tiếp cho tới khi đủ
    // `pageSize` dòng rồi lấy **trọn** nhóm, nên không bao giờ cắt mất dòng phòng vật lý.
    const trangNhom = chiaTrangTheoNhom(nhomLoc, query.limit);
    const cuaTrang = trangNhom[Math.max(1, query.page) - 1] || null;
    const banList = cuaTrang
      ? nhomLoc.slice(cuaTrang.batDau, cuaTrang.ketThuc).map((nhom) => nhom.ban_ma)
      : [];

    const phongList = await TonPhongKSModel.getPhongCuaNhom(ksMa, boLoc, banList);
    const total = nhomLoc.reduce((tong, nhom) => tong + Number(nhom.so_phong), 0);

    const banMaList = [...new Set(phongList.map((phong) => phong.ban_ma))];
    const [ganRows, giaRows] = await Promise.all([
      TonPhongKSModel.getGanTheoNgay(
        phongList.map((phong) => phong.phong_ma),
        ngay
      ),
      TonPhongKSModel.getGiaChonTheoNgay(banMaList, ngay),
    ]);

    // Khoá ô = "phong_ma|kg_ma" / "ban_ma|kg_ma" để tra cứu O(1), không N+1.
    const ganTheoO = new Map();
    for (const row of ganRows) ganTheoO.set(`${row.phong_ma}|${row.kg_ma}`, row);

    const tranTheoO = new Map();
    for (const row of giaRows) tranTheoO.set(`${row.ban_ma}|${row.kg_ma}`, Number(row.tran));

    const items = phongList.map((phong) => {
      // `VH-09`: vô hiệu theo **ô** (phòng × khung giờ) — BE đã trả mảng khung giờ vô hiệu
      // và số phòng mở bán theo từng khung giờ, FE chỉ tra theo `kg_ma`.
      const kgVoHieu = new Set(phong.kg_vo_hieu || []);
      const kgVoHieuRieng = new Set(phong.kg_vo_hieu_rieng || []);
      const kgNhomVoHieu = new Set(phong.kg_nhom_vo_hieu || []);
      const moBanTheoKg = phong.so_phong_mo_ban || {};
      const soKhungGio = Number(phong.so_khung_gio) || 0;

      const o = khungGioRows.map((kg) => {
        const gan = ganTheoO.get(`${phong.phong_ma}|${kg.kg_ma}`) || null;
        const khoaTran = `${phong.ban_ma}|${kg.kg_ma}`;
        const tran = tranTheoO.has(khoaTran) ? tranTheoO.get(khoaTran) : null;
        const daThanhToan = gan?.hdks_trangthai_tt === TT_DA_THANH_TOAN;
        const voHieuO = kgVoHieu.has(kg.kg_ma);
        // Trạng thái nhận phòng chỉ có nghĩa với ô đã thanh toán (`TON-21`).
        const nhanTrangThai = daThanhToan
          ? trangThaiNhan(
              {
                checkinLuc: gan.cki_luc,
                checkoutLuc: gan.cko_luc,
                batDau: gan.bat_dau,
              },
              bayGio
            )
          : null;

        return {
          kg_ma: kg.kg_ma,
          trang_thai: trangThaiO({
            coDon: Boolean(gan),
            daThanhToan,
            daDuyet: phong.da_duyet !== false,
            voHieu: voHieuO,
            tran,
            soPhongVatLy: phong.so_phong_vat_ly,
            soPhongMoBan: Number(moBanTheoKg[kg.kg_ma]) || 0,
          }),
          tran,
          // Cờ theo đúng ô đang xét — panel và lưới dùng để biết đang vô hiệu vì đâu.
          vo_hieu: voHieuO,
          vo_hieu_rieng: kgVoHieuRieng.has(kg.kg_ma),
          nhom_vo_hieu: kgNhomVoHieu.has(kg.kg_ma),
          hdks_ma: gan?.hdks_ma ?? null,
          ten_khach: gan?.hdks_tenkhach ?? null,
          han_thanh_toan: gan?.hdks_hanthanhtoan ?? null,
          don_vi: gan?.pdd_donvi ?? null,
          checkin_luc: gan?.cki_luc ?? null,
          checkout_luc: gan?.cko_luc ?? null,
          so_khach: gan?.cki_so_khach ?? null,
          nhan_trang_thai: nhanTrangThai,
          tre_phut:
            nhanTrangThai === TRANG_THAI_NHAN.QUA_GIO
              ? phutQuaGio(gan.bat_dau, bayGio)
              : 0,
        };
      });

      return {
        phong_ma: phong.phong_ma,
        phong_so: phong.phong_so,
        phong_ten: phong.phong_ten,
        phong_succhua: phong.phong_succhua,
        tang_stt: phong.tang_stt,
        tang_ten: phong.tang_ten,
        khu_ma: phong.khu_ma,
        khu_ten: phong.khu_ten,
        phong_ban_ma: phong.ban_ma,
        phong_ban_ten: phong.ban_ten,
        la_phong_con: phong.ban_ma !== phong.phong_ma,
        so_phong_vat_ly: phong.so_phong_vat_ly,
        // `VH-10`: `vo_hieu` = **cả phòng** (mọi khung giờ đều vô hiệu);
        // `so_khung_gio_vo_hieu` để nhãn ghi đúng số khung giờ đang nghỉ.
        vo_hieu: phong.vo_hieu === true,
        so_khung_gio: soKhungGio,
        so_khung_gio_vo_hieu: (phong.kg_vo_hieu || []).length,
        vo_hieu_rieng: kgVoHieuRieng.size > 0,
        nhom_vo_hieu: soKhungGio > 0 && kgNhomVoHieu.size === soKhungGio,
        da_duyet: phong.da_duyet !== false,
        // `TON-29`: nhóm hiện đủ phòng, cờ cho biết phòng này có khớp bộ lọc hiện tại không.
        khop_loc: phong.khop_loc !== false,
        o,
      };
    });

    const mauSo =
      tongQuan.phong_da_ban + tongQuan.phong_giu_cho + tongQuan.phong_trong;
    const congSuat =
      mauSo > 0
        ? Math.round(
            ((tongQuan.phong_da_ban + tongQuan.phong_giu_cho) / mauSo) * 1000
          ) / 10
        : 0;

    return {
      items,
      meta: {
        ...buildMeta(query, total),
        // `totalPages` theo **nhóm** (số trang thật), không suy từ `total / pageSize`;
        // `so_nhom` để footer ghi “28 phòng · 3 nhóm” (`TON-29`).
        totalPages: trangNhom.length,
        so_nhom: nhomLoc.length,
        ngay,
        // `TON-31`: SĐT đã chuẩn hoá (chỉ chữ số) + ngày khác có đơn của khách.
        sdt: query.sdt || null,
        ngay_co_don: ngayCoDon,
        so_ngay_co_don: ngayCoDon.length,
        gio_server: bayGio.toISOString(),
        khung_gio: khungGioRows.map(moTaKhungGio),
        tong_quan: { ...tongQuan, cong_suat: congSuat },
        canh_bao: canhBao,
      },
    };
  },

  /**
   * Chi tiết **một** ô (phòng vật lý × khung giờ × ngày) — §5.2.
   * Phòng/khung giờ không thuộc khách sạn ⇒ `404` (TON-12).
   */
  getChiTietO: async (ksMa, query) => {
    await ThanhToanService.quetDonQuaHan();

    const phong = await TonPhongKSModel.getChiTietPhong(ksMa, query.phong_ma, query.ngay);
    if (!phong) throw AppError.notFound('Không tìm thấy phòng');

    const kg = await TonPhongKSModel.getKhungGioTheoMa(ksMa, query.kg_ma);
    if (!kg) throw AppError.notFound('Không tìm thấy khung giờ');

    const [giaRows, don] = await Promise.all([
      TonPhongKSModel.getGiaChonTheoNgay([phong.ban_ma], query.ngay),
      TonPhongKSModel.getDonCuaO(query.phong_ma, query.kg_ma, query.ngay),
    ]);

    // Khách lưu trú **thực tế của đúng suất** (`checkin_khach`) — `TON-28`.
    // Chỉ đọc khi ô có đơn; panel hiện đủ 7 trường khai báo lúc check-in (`CI-21`).
    const khachRows =
      don?.hdks_ma && don?.pdd_donvi
        ? await TonPhongKSModel.getKhachCuaSuat(don.hdks_ma, don.pdd_donvi)
        : [];

    const tranRow = giaRows.find((row) => row.kg_ma === kg.kg_ma);
    const tran = tranRow ? Number(tranRow.tran) : null;

    // `VH-09`: cờ vô hiệu đọc theo **đúng ô** đang xem; `ca_phong` = mọi khung giờ đều nghỉ.
    const kgVoHieu = new Set(phong.kg_vo_hieu || []);
    const voHieuO = kgVoHieu.has(kg.kg_ma);
    const soPhongMoBan = Number((phong.so_phong_mo_ban || {})[kg.kg_ma]) || 0;

    // Trạng thái nhận phòng của đúng suất đang xem (`TON-21`) — cùng quy tắc với lưới.
    const bayGio = new Date();
    const daThanhToan = don?.hdks_trangthai_tt === TT_DA_THANH_TOAN;
    const nhanTrangThai = daThanhToan
      ? trangThaiNhan(
          { checkinLuc: don.cki_luc, checkoutLuc: don.cko_luc, batDau: don.bat_dau },
          bayGio
        )
      : null;

    // Cửa sổ nhận phòng của **cả suất** (min giờ vào → max giờ trả, kể cả khung qua đêm) —
    // `CI-30`. Panel dùng `nhan_duoc`/`ly_do_khoa` để khoá nút và nêu lý do.
    const cuaSo = trangThaiCuaSo(don?.nhan_tu, don?.nhan_den, bayGio);
    const trongCuaSo = cuaSo.trang_thai === TRANG_THAI_CUA_SO.TRONG;

    return {
      phong: {
        phong_ma: phong.phong_ma,
        phong_so: phong.phong_so,
        phong_ten: phong.phong_ten,
        khu_ten: phong.khu_ten,
        tang_ten: phong.tang_ten,
        phong_ban_ma: phong.ban_ma,
        phong_ban_ten: phong.ban_ten,
      },
      kg: moTaKhungGio(kg),
      ngay: query.ngay,
      trang_thai: trangThaiO({
        coDon: Boolean(don),
        daThanhToan: don?.hdks_trangthai_tt === TT_DA_THANH_TOAN,
        daDuyet: phong.da_duyet !== false,
        voHieu: voHieuO,
        tran,
        soPhongVatLy: phong.so_phong_vat_ly,
        soPhongMoBan,
      }),
      tran,
      so_phong_vat_ly: phong.so_phong_vat_ly,
      so_phong_mo_ban: soPhongMoBan,
      // `VH-09..VH-11`: ô này có vô hiệu không, tự vô hiệu hay kế thừa phòng đại diện,
      // và cả phòng đã vô hiệu toàn bộ chưa (để panel hiện đúng nút mở lại).
      vo_hieu: voHieuO,
      vo_hieu_rieng: (phong.kg_vo_hieu_rieng || []).includes(kg.kg_ma),
      nhom_vo_hieu: (phong.kg_nhom_vo_hieu || []).includes(kg.kg_ma),
      ca_phong: phong.vo_hieu === true,
      so_khung_gio: Number(phong.so_khung_gio) || 0,
      kg_vo_hieu: phong.kg_vo_hieu || [],
      kg_vo_hieu_rieng: phong.kg_vo_hieu_rieng || [],
      // Trạng thái nhận phòng suy ra từ giờ server — `TON-21`; `null` khi ô chưa bán.
      nhan_trang_thai: nhanTrangThai,
      tre_phut:
        nhanTrangThai === TRANG_THAI_NHAN.QUA_GIO ? phutQuaGio(don?.bat_dau, bayGio) : 0,
      // Cửa sổ nhận phòng của suất (CI-30): mốc sớm nhất / muộn nhất + có nhận được không.
      nhan_tu: don?.nhan_tu ?? null,
      nhan_den: don?.nhan_den ?? null,
      nhan_duoc: don ? trongCuaSo : null,
      ly_do_khoa: don && !trongCuaSo ? cuaSo.trang_thai : null,
      don: don
        ? {
            hdks_ma: don.hdks_ma,
            don_vi: don.pdd_donvi,
            hdks_tenkhach: don.hdks_tenkhach,
            hdks_sdt: don.hdks_sdt,
            hdks_trangthai_tt: don.hdks_trangthai_tt,
            hdks_hanthanhtoan: don.hdks_hanthanhtoan,
            hdks_thoidiemlaphd: don.hdks_thoidiemlaphd,
            so_phong_vat_ly_cua_don: don.so_phong_vat_ly_cua_don,
            so_phong_cua_don: don.so_phong_cua_don,
            // Nhận/trả phòng thực tế của đúng suất đang xem (UC-KS-TRAPHONG-01 §5.4, CI-20).
            checkin: don.cki_luc
              ? {
                  luc: don.cki_luc,
                  so_khach: Number(don.cki_so_khach) || 0,
                  ghi_chu: don.cki_ghi_chu ?? null,
                  // Chỉ suất đã ở mới có khách khai; dữ liệu suất nhận trước migration 039
                  // để trống (CI-25) nên `da_khai_khach = false`.
                  khach_dai_dien: don.khach_dai_dien ?? null,
                  da_khai_khach: Number(don.so_khach_khai) > 0,
                  // Danh sách khách đã khai của **đúng suất** (`TON-28`): đủ 7 trường
                  // như lúc check-in, sắp theo `ckk_stt` (khách #1 là người đại diện).
                  khach: khachRows.map(toKhachItem),
                }
              : null,
            checkout: don.cko_luc
              ? {
                  luc: don.cko_luc,
                  ghi_chu: don.cko_ghi_chu ?? null,
                }
              : null,
          }
        : null,
    };
  },

  /**
   * Bảng dịch vụ × N ngày (mặc định 7) — TON-17.
   * Dùng đúng `buildTonTheoNgay` + `gomTonTheoDichVu` của màn tồn dịch vụ hiện có để
   * hai màn không lệch số.
   */
  getTonDichVu: async (ksMa, query) => {
    const tuNgay = query.tu_ngay || formatDateOnly(new Date());
    const soNgay = query.so_ngay;
    const ngayList = dsNgay(tuNgay, soNgay);
    const denNgay = ngayList[ngayList.length - 1];

    const dichVuRows = await TonPhongKSModel.getDichVu(ksMa, query.khu_ma || null);
    const tonRows = await TonDichVuModel.getTheoKhoang(
      dichVuRows.map((dv) => dv.dvks_ma),
      tuNgay,
      denNgay
    );
    const tonTheoDichVu = gomTonTheoDichVu(tonRows);

    const items = dichVuRows.map((dv) => ({
      dvks_ma: dv.dvks_ma,
      dvks_ten: dv.dvks_ten,
      gio_phucvu:
        dv.gio_bat_dau && dv.gio_ket_thuc ? `${dv.gio_bat_dau}–${dv.gio_ket_thuc}` : null,
      toi_da: Number(dv.cap) || 0,
      ton_theo_ngay: buildTonTheoNgay({
        cap: dv.cap,
        ngayList,
        conLaiTheoNgay: tonTheoDichVu.get(dv.dvks_ma),
      }),
    }));

    return {
      items,
      meta: { tu_ngay: tuNgay, den_ngay: denNgay, so_ngay: soNgay },
    };
  },
};

module.exports = TonPhongKSService;
