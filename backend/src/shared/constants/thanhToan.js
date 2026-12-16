// src/shared/constants/thanhToan.js
/**
 * Hằng số dùng chung cho thanh toán QR (`thanhtoan_hdks`, `hoadonkhachsan`).
 * Một nguồn duy nhất để service đặt đơn, service thanh toán và webhook không lệch nhau
 * (UC-KH-THANHTOAN-01).
 *
 * Ghi chú nghiệp vụ (chốt 16/12/2026):
 * - Giữ tồn **15 phút** kể từ lúc đặt đơn; quá hạn ⇒ tự huỷ + hoàn tồn.
 * - Chỉ hỗ trợ chuyển khoản/VietQR (`PTTT01`).
 * - `hdks_trangthai_tt` tách khỏi trạng thái đơn: huỷ do quá hạn dùng `TTD02` của
 *   `trangthaidon`, **không** thêm trạng thái tiền mới.
 */
const GIU_CHO_PHUT = 15;
const PTTT_CHUYEN_KHOAN = 'PTTT01';
const TTD_DA_DAT = 'TTD01';
const TTD_DA_HUY = 'TTD02';

/** Trạng thái tiền của hoá đơn (`chk_hdks_trangthai_tt`). */
const TT_CHUA_THANH_TOAN = 'CHUA_THANH_TOAN';
const TT_DA_THANH_TOAN = 'DA_THANH_TOAN';
const TT_HOAN_TIEN = 'HOAN_TIEN';

/** Trạng thái giao dịch QR (`thanhtoan_hdks_tt_trangthai_check`). */
const GD_CHO_THANH_TOAN = 'CHO_THANH_TOAN';
const GD_DA_THANH_TOAN = 'DA_THANH_TOAN';
const GD_HET_HAN = 'HET_HAN';
/** Khách chủ động huỷ khi chưa trả tiền (đóng mã QR) — khác `HET_HAN` do quá hạn. */
const GD_HUY = 'HUY';

module.exports = {
  GIU_CHO_PHUT,
  PTTT_CHUYEN_KHOAN,
  TTD_DA_DAT,
  TTD_DA_HUY,
  TT_CHUA_THANH_TOAN,
  TT_DA_THANH_TOAN,
  TT_HOAN_TIEN,
  GD_CHO_THANH_TOAN,
  GD_DA_THANH_TOAN,
  GD_HET_HAN,
  GD_HUY,
};
