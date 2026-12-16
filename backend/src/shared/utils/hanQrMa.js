// src/shared/utils/hanQrMa.js
/**
 * Hạn hiệu lực **mã QR tất toán phí sàn** (`thanhtoan_phisan.ttps_han_qr`) — `PHISAN-13`.
 *
 * Mã chỉ hiện trong `SO_PHUT_HAN_QR` phút kể từ lần đầu khách sạn mở phiếu; hết hạn thì
 * trang ẩn ảnh QR và hiện nút **Tạo mã mới** (gia hạn thêm 15 phút, giữ nguyên số tiền,
 * nội dung, hạn trả). Đây là lớp **giao diện**: webhook SePay vẫn ghi nhận tiền về muộn
 * (`PHISAN-09`) nên quá hạn mã **không** làm mất tiền của khách sạn.
 *
 * Hàm thuần, không đọc DB, không `new Date()` ngầm khi test (`now` truyền vào được).
 */

/**
 * Mã QR còn hiệu lực tại mốc `now`?
 *
 * - `han` rỗng (`NULL`) ⇒ **còn** hiệu lực: lần đọc này sẽ chốt `now() + 15 phút`.
 * - `han` không đọc được thành ngày ⇒ coi như còn hiệu lực (dữ liệu lạ không chặn bán).
 * - Còn lại: hết hạn khi `han <= now`.
 *
 * @param {string|Date|null|undefined} han mốc hết hiệu lực (`ttps_han_qr`)
 * @param {number|Date} [now] mốc so sánh (ms hoặc `Date`); mặc định hiện tại
 * @returns {boolean}
 */
function conHieuLuc(han, now = Date.now()) {
  if (!han) return true;

  const moc = han instanceof Date ? han.getTime() : new Date(String(han).replace(' ', 'T')).getTime();
  if (Number.isNaN(moc)) return true;

  const hienTai = now instanceof Date ? now.getTime() : Number(now);
  if (!Number.isFinite(hienTai)) return true;

  return moc > hienTai;
}

module.exports = { conHieuLuc };
