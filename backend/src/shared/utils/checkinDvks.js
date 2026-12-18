// src/shared/utils/checkinDvks.js
/**
 * Hàm thuần cho màn "Lễ tân - nhận dịch vụ" (UC-KS-CHECKINDV-01, `DVCI-01..DVCI-10`).
 *
 * - `gioHienThi`: `time` của PostgreSQL (`08:30:00`) hoặc `Date` → `HH:MM`.
 * - `moTaKhungGio`: khung phục vụ của dịch vụ → `08:30–23:00` cho bảng và câu báo lỗi.
 * - `soLuotConLai`: `so_luot - da_dung`, không âm.
 * - `lyDoKhoaDichVu`: vì sao **chưa** bấm nhận được (chỉ hiển thị; server vẫn chặn cuối).
 *
 * Trạng thái `TRANG_THAI_DICH_VU` **không** tính ở đây mà tính trong SQL
 * (`checkinDvksModel`) để lọc/phân trang phía server dùng đúng một nguồn (`DVCI-05`).
 * Không truy vấn, không đọc `req/res` (BE-SV-01).
 */

const { LY_DO_KHOA_DICH_VU, TRANG_THAI_DICH_VU } = require('../constants/checkinDvks');

const hai = (so) => String(so).padStart(2, '0');

/** `08:30:00` | `Date` | `null` → `08:30` (null/rỗng → `''`). */
function gioHienThi(value) {
  if (!value) return '';
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? '' : `${hai(value.getHours())}:${hai(value.getMinutes())}`;
  }

  const match = String(value).match(/(\d{2}):(\d{2})/);
  return match ? `${match[1]}:${match[2]}` : String(value);
}

/** Khung phục vụ `08:30–23:00`; thiếu một đầu thì hiện `—`. */
function moTaKhungGio(batDau, ketThuc) {
  const tu = gioHienThi(batDau);
  const den = gioHienThi(ketThuc);
  if (!tu || !den) return '—';
  return `${tu}–${den}`;
}

/** Số lượt còn lại của một dòng dịch vụ (`so_luot - da_dung`, không âm). */
function soLuotConLai(soLuot, daDung) {
  const tong = Number(soLuot);
  const da = Number(daDung);
  if (!Number.isFinite(tong)) return 0;
  const con = tong - (Number.isFinite(da) ? da : 0);
  return con > 0 ? Math.trunc(con) : 0;
}

/**
 * Lý do chưa nhận được của một dòng (chỉ để tắt nút + nêu lý do — `DVCI-06`).
 * Trả `null` khi **đang** trong khung phục vụ, đúng ngày và còn lượt.
 *
 * @param {{trang_thai:string, ngay:string, hom_nay:string,
 *   bat_dau:Date, ket_thuc:Date, bay_gio:Date}} item
 * @returns {string|null}
 */
function lyDoKhoaDichVu({ trang_thai, ngay, hom_nay, bat_dau, ket_thuc, bay_gio }) {
  if (trang_thai === TRANG_THAI_DICH_VU.DA_DUNG) return LY_DO_KHOA_DICH_VU.DA_DUNG;
  if (ngay !== hom_nay) return LY_DO_KHOA_DICH_VU.KHAC_NGAY;
  if (bat_dau instanceof Date && bay_gio < bat_dau) return LY_DO_KHOA_DICH_VU.CHUA_TOI;
  if (ket_thuc instanceof Date && bay_gio >= ket_thuc) return LY_DO_KHOA_DICH_VU.QUA_GIO;
  return null;
}

/** Mốc giờ trong câu báo lỗi: `Date`/`time` → `HH:MM`. */
function moTaMocGio(value) {
  return gioHienThi(value) || '—';
}

module.exports = {
  gioHienThi,
  moTaKhungGio,
  soLuotConLai,
  lyDoKhoaDichVu,
  moTaMocGio,
};
