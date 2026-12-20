// src/shared/utils/donDatPhong.js
/**
 * Map row hoá đơn đặt phòng sang payload FE (UC-KH-DATPHONG-03, UC-KH-TAIKHOAN-03,
 * UC-KS-DONHANG-01).
 *
 * Dùng chung cho màn khách và màn khách sạn để hai nơi không lệch tên trường.
 * Hàm thuần, không truy vấn (BE-SV-01).
 */

const { gomPhongVatLy } = require('./checkin');
const { soLuotConLai } = require('./checkinDvks');

/** `numeric` của PostgreSQL trả về chuỗi ⇒ đổi sang số cho FE (null giữ nguyên). */
function toNumber(value) {
  if (value === null || value === undefined) return null;
  const so = Number(value);
  return Number.isFinite(so) ? so : null;
}

/** `2026-12-20` ⇒ `20/12/2026` cho message lỗi. */
function formatVnDate(ngay) {
  const [year, month, day] = String(ngay).split('-');
  return day && month && year ? `${day}/${month}/${year}` : String(ngay);
}

/** Một dòng danh sách đơn (khách và khách sạn dùng chung). */
function toDonItem(row) {
  return {
    hdks_ma: row.hdks_ma,
    hdks_thoidiemlaphd: row.hdks_thoidiemlaphd,
    ks_ma: row.ks_ma,
    ks_ten: row.ks_ten,
    hdks_tenkhach: row.hdks_tenkhach,
    hdks_sdt: row.hdks_sdt,
    hdks_email: row.hdks_email,
    hdks_ghichu: row.hdks_ghichu,
    tong_tien_phong: toNumber(row.hdks_tongtienphong) ?? 0,
    tong_tien_dichvu: toNumber(row.hdks_tongtiendichvu) ?? 0,
    tong_tien_thanhtoan: toNumber(row.hdks_tongtienthanhtoan) ?? 0,
    trang_thai_tt: row.hdks_trangthai_tt ?? null,
    han_thanh_toan: row.hdks_hanthanhtoan ?? null,
    ttd_ma: row.ttd_ma ?? null,
    ttd_ten: row.ttd_ten ?? null,
    so_phong: toNumber(row.so_phong) ?? 0,
    ngay_nhan: row.ngay_nhan,
    ngay_tra: row.ngay_tra,
  };
}

/**
 * Chi tiết đơn.
 *
 * `anThongTinNoiBo` = `true` cho màn **khách** (chốt 16/12/2026, bổ sung 20/12/2026):
 * - Trả `phong_ten` + `cong_khai` để khách biết **mình đã đặt phòng nào** và bấm mở
 *   `/phong/:phongMa` ở tab mới khi phòng còn công khai (`DH-01`, `DH-02`).
 * - Vẫn **không** trả `phong_so` (số phòng vật lý), `phongVatLy`, giờ nhận/trả phòng hay
 *   khách lưu trú (`CI-12`, `CI-25`).
 * - Không trả `giathue` (giá khách sạn nhận) — khách chỉ thấy `dongia` mình phải trả,
 *   tránh lộ phí sàn qua Network (chốt 16/12/2026, `SEC`).
 *
 * Màn khách sạn truyền `false`: trả đủ tên/số phòng và cả hai giá để đối soát.
 *
 * Thanh toán (UC-KH-THANHTOAN-01): cả hai màn đều thấy `hdks_trangthai_tt` +
 * `hdks_hanthanhtoan` để hiện trạng thái tiền và đếm ngược giữ chỗ. Riêng `hdks_phisan`
 * (phí sàn khách sạn trả) **chỉ** trả cho khách sạn/sàn — khách thấy sẽ lộ cấu trúc giá.
 */
function toDonChiTiet(
  { dau, phongRows, dvRows, lichSu, phongVatLyRows = [], khachRows = [] },
  { anThongTinNoiBo = false } = {}
) {
  return {
    hdks_ma: dau.hdks_ma,
    hdks_thoidiemlaphd: dau.hdks_thoidiemlaphd,
    ks_ma: dau.ks_ma,
    ks_ten: dau.ks_ten,
    hdks_tenkhach: dau.hdks_tenkhach,
    hdks_sdt: dau.hdks_sdt,
    hdks_email: dau.hdks_email,
    hdks_ghichu: dau.hdks_ghichu,
    tong_tien_phong: toNumber(dau.hdks_tongtienphong) ?? 0,
    tong_tien_dichvu: toNumber(dau.hdks_tongtiendichvu) ?? 0,
    tong_tien_thanhtoan: toNumber(dau.hdks_tongtienthanhtoan) ?? 0,
    trang_thai_tt: dau.hdks_trangthai_tt ?? null,
    han_thanh_toan: dau.hdks_hanthanhtoan ?? null,
    ...(anThongTinNoiBo ? {} : { phi_san: toNumber(dau.hdks_phisan) ?? 0 }),
    ttd_ma: dau.ttd_ma ?? null,
    ttd_ten: dau.ttd_ten ?? null,
    phong: phongRows.map((row) => ({
      phong_ma: row.phong_ma,
      // Tên phòng bán được + cờ công khai: **cả hai** màn cùng thấy. Khách dùng
      // `cong_khai` để quyết định có mở được `/phong/:phongMa` hay không (`DH-02`).
      phong_ten: row.phong_ten,
      cong_khai: row.cong_khai === true,
      // Số phòng vật lý chỉ màn khách sạn thấy (CI-12).
      ...(anThongTinNoiBo ? {} : { phong_so: row.phong_so }),
      kg_ma: row.kg_ma,
      kg_ten: row.kg_ten,
      ngay: row.ngay,
      so_luong: toNumber(row.so_luong) ?? 0,
      dongia: toNumber(row.dongia) ?? 0,
      ...(anThongTinNoiBo ? {} : { giathue: toNumber(row.giathue) ?? 0 }),
      thanh_tien: toNumber(row.thanh_tien) ?? 0,
    })),
    // Chỉ màn khách sạn: từng **suất** = phòng vật lý + nhận phòng + khách lưu trú (CI-12, CI-25).
    ...(anThongTinNoiBo
      ? {}
      : { phongVatLy: gomPhongVatLy(phongVatLyRows, khachRows) }),
    dichVu: dvRows.map((row) => ({
      dvks_ma: row.dvks_ma,
      dvks_ten: row.dvks_ten,
      ngay: row.ngay,
      so_luot: toNumber(row.so_luot) ?? 0,
      da_dung: toNumber(row.da_dung) ?? 0,
      con_lai: soLuotConLai(row.so_luot, row.da_dung),
      so_luong: toNumber(row.so_luot) ?? 0,
      dongia: toNumber(row.dongia) ?? 0,
      ...(anThongTinNoiBo ? {} : { giathue: toNumber(row.giathue) ?? 0 }),
      thanh_tien: toNumber(row.thanh_tien) ?? 0,
    })),
    lichSuTrangThai: lichSu.map((row) => ({
      ttd_ma: row.ttd_ma,
      ttd_ten: row.ttd_ten,
      thoidiem: row.thoidiem,
      ghi_chu: row.ghi_chu,
    })),
  };
}

module.exports = { toNumber, formatVnDate, toDonItem, toDonChiTiet };
