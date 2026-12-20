// src/shared/constants/thanhToan.js
/**
 * Hằng số dùng chung cho thanh toán QR (`thanhtoan_hdks`, `lan_thanh_toan`,
 * `hoadonkhachsan`). Một nguồn duy nhất để service đặt đơn, service thanh toán và webhook
 * không lệch nhau (UC-KH-THANHTOAN-01, §7.21 `TT-01..TT-14`).
 *
 * Ghi chú nghiệp vụ (chốt 18/12/2026):
 * - Giữ tồn **2 phút** kể từ lúc tạo đơn; đóng hộp thoại QR hoặc hết hạn mà chưa có tiền
 *   ⇒ đơn tạm bị **xoá cứng** (`TT-04`, `TT-05`).
 * - Chỉ hỗ trợ chuyển khoản/VietQR (`PTTT01`).
 * - `hdks_trangthai_tt` tách khỏi trạng thái đơn; đơn tạm bị xoá nên **không** thêm trạng
 *   thái huỷ mới (`TT-13`).
 * - `TTD03 Hoàn thành` là trạng thái **duy nhất** do hệ thống tự ghi: khi đơn đã trả đủ các
 *   suất phòng hoặc đã qua ngày sử dụng (`DH-03..DH-05`).
 */
const GIU_CHO_PHUT = 2;
const PTTT_CHUYEN_KHOAN = 'PTTT01';
const TTD_DA_DAT = 'TTD01';
const TTD_DA_HUY = 'TTD02';
const TTD_HOAN_THANH = 'TTD03';
/** Tiền tố ghi chú để phân biệt mốc `TTD03` do **hệ thống** ghi với mốc người dùng nhập. */
const GHI_CHU_HE_THONG_TTD03 = 'Hệ thống:';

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

/**
 * Trạng thái **sổ lần thanh toán** (`lan_thanh_toan.ltt_trangthai`, `TT-01`).
 * Vòng đời: `DANG_GIU` → `DA_THANH_TOAN` | `DA_HUY` | `HET_HAN` → (`TRA_TRE` →)
 * `DA_HOAN_TIEN` | `BO_QUA`.
 */
const LTT_DANG_GIU = 'DANG_GIU';
const LTT_DA_THANH_TOAN = 'DA_THANH_TOAN';
const LTT_DA_HUY = 'DA_HUY';
const LTT_HET_HAN = 'HET_HAN';
/** Tiền về sau khi đơn tạm đã bị xoá/hết hạn — khách sạn xử lý ở tab Chuyển tiền trễ. */
const LTT_TRA_TRE = 'TRA_TRE';
const LTT_DA_HOAN_TIEN = 'DA_HOAN_TIEN';
const LTT_BO_QUA = 'BO_QUA';

/** Ba trạng thái tab **Chuyển tiền trễ** hiển thị (`TT-09`, `TT-10`). */
const LTT_TAB = [LTT_TRA_TRE, LTT_DA_HOAN_TIEN, LTT_BO_QUA];

module.exports = {
  GIU_CHO_PHUT,
  PTTT_CHUYEN_KHOAN,
  TTD_DA_DAT,
  TTD_DA_HUY,
  TTD_HOAN_THANH,
  GHI_CHU_HE_THONG_TTD03,
  TT_CHUA_THANH_TOAN,
  TT_DA_THANH_TOAN,
  TT_HOAN_TIEN,
  GD_CHO_THANH_TOAN,
  GD_DA_THANH_TOAN,
  GD_HET_HAN,
  GD_HUY,
  LTT_DANG_GIU,
  LTT_DA_THANH_TOAN,
  LTT_DA_HUY,
  LTT_HET_HAN,
  LTT_TRA_TRE,
  LTT_DA_HOAN_TIEN,
  LTT_BO_QUA,
  LTT_TAB,
};
