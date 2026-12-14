// src/shared/utils/giaMacDinh.js
const { formatDateOnly } = require('./dateOnly');

/**
 * Quyết định cách lưu giá mặc định của **một khung giờ** (UC-KS-PHONG-01).
 *
 * - `insert`: khung giờ chưa có dòng giá nào đang mở.
 * - `overwrite`: dòng đang mở **chưa có hiệu lực** (bắt đầu từ hôm nay hoặc
 *   tương lai) và ngày áp dụng không sau ngày bắt đầu đó ⇒ chỉ đổi số tiền,
 *   giữ nguyên ngày bắt đầu, không sinh dòng lịch sử.
 * - `replace`: ngày áp dụng sau ngày bắt đầu của dòng đang mở ⇒ đóng dòng cũ
 *   bằng ngày liền trước rồi chèn dòng mới.
 * - `conflict`: dòng đang mở đã có hiệu lực từ quá khứ mà ngày áp dụng lại
 *   không sau ngày bắt đầu ⇒ chặn, để không sửa lịch sử giá đã bán.
 *
 * @param {{
 *   openStart?: Date|string|null,
 *   ngayApDung: Date|string,
 *   today?: Date|string,
 * }} input
 * @returns {'insert'|'overwrite'|'replace'|'conflict'}
 */
function planMacDinhSave({ openStart, ngayApDung, today = new Date() }) {
  if (!openStart) return 'insert';

  const batDau = formatDateOnly(openStart);
  const apDung = formatDateOnly(ngayApDung);
  const homNay = formatDateOnly(today);

  if (apDung > batDau) return 'replace';
  if (batDau >= homNay) return 'overwrite';
  return 'conflict';
}

module.exports = { planMacDinhSave };
