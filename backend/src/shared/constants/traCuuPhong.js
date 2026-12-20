// src/shared/constants/traCuuPhong.js
/**
 * Hằng số dùng chung cho màn "Tra cứu phòng trống" (UC-KS-TRACUU-01, §7.16).
 * Trạng thái ô và cửa sổ ngày phải khớp giữa model, service và validator —
 * gom về một nơi để không lệch nhau (TON-13, TON-14).
 */

/**
 * Trạng thái một ô (phòng vật lý × khung giờ) của ngày đang xem — TON-13, `VH-05`.
 * `VO_HIEU` = phòng (hoặc phòng đại diện của nhóm) đang bị vô hiệu ⇒ không bán được.
 */
const TRANG_THAI_O = {
  TRONG: 'TRONG',
  DA_BAN: 'DA_BAN',
  GIU_CHO: 'GIU_CHO',
  KHONG_BAN: 'KHONG_BAN',
  LOI_CAU_HINH: 'LOI_CAU_HINH',
  VO_HIEU: 'VO_HIEU',
};

/**
 * Trạng thái **nhận phòng** của một ô `DA_BAN` (TON-21) — suy ra từ `checkin_hdks`,
 * **không** thay cho `TRANG_THAI_O`. Server tính bằng giờ server; FE chỉ hiển thị.
 */
const TRANG_THAI_NHAN = {
  CHUA_NHAN: 'CHUA_NHAN',
  QUA_GIO: 'QUA_GIO',
  DANG_O: 'DANG_O',
  DA_TRA: 'DA_TRA',
};

/** Đơn đã trả tiền mới tính là "đã bán"; còn lại là "giữ chỗ" (TON-13). */
const TT_DA_THANH_TOAN = 'DA_THANH_TOAN';

/** Cửa sổ tra cứu: hôm nay .. hôm nay + 59 ngày (khớp UC-KH-DATPHONG-03). */
const SO_NGAY_TRA_CUU = 60;
const SO_NGAY_TRA_CUU_TOI_DA = 59;

/** Bảng tồn dịch vụ: 1..30 ngày, mặc định 7 (TON-17). */
const SO_NGAY_DICH_VU_MAC_DINH = 7;
const SO_NGAY_DICH_VU_TOI_DA = 30;

/** Chu kỳ tự làm mới của giao diện, tính bằng giây (TON-18 — FE dùng lại cùng con số). */
const CHU_KY_LAM_MOI_GIAY = 20;

module.exports = {
  TRANG_THAI_O,
  TRANG_THAI_NHAN,
  TT_DA_THANH_TOAN,
  SO_NGAY_TRA_CUU,
  SO_NGAY_TRA_CUU_TOI_DA,
  SO_NGAY_DICH_VU_MAC_DINH,
  SO_NGAY_DICH_VU_TOI_DA,
  CHU_KY_LAM_MOI_GIAY,
};
