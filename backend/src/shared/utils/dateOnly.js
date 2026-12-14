// src/shared/utils/dateOnly.js
/**
 * Ngày dạng `YYYY-MM-DD` theo giờ địa phương của server.
 * Không dùng `toISOString()` vì sẽ lệch một ngày ở múi giờ dương (UTC+7).
 */

/**
 * Chuẩn hoá một `Date` hoặc chuỗi ngày thành `YYYY-MM-DD`.
 * Chuỗi đã đúng dạng thì giữ nguyên 10 ký tự đầu.
 *
 * @param {Date|string} [value]
 * @returns {string}
 */
function formatDateOnly(value = new Date()) {
  if (typeof value === 'string') {
    const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
  }
  const date = value instanceof Date ? value : new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Ngày liền trước `ngay` theo lịch địa phương.
 *
 * @param {Date|string} ngay
 * @returns {string} `YYYY-MM-DD`
 */
function previousDateOnly(ngay) {
  const [year, month, day] = formatDateOnly(ngay).split('-').map(Number);
  return formatDateOnly(new Date(year, month - 1, day - 1));
}

/**
 * Ngày liền sau `ngay` theo lịch địa phương.
 *
 * @param {Date|string} ngay
 * @returns {string} `YYYY-MM-DD`
 */
function nextDateOnly(ngay) {
  const [year, month, day] = formatDateOnly(ngay).split('-').map(Number);
  return formatDateOnly(new Date(year, month - 1, day + 1));
}

module.exports = { formatDateOnly, previousDateOnly, nextDateOnly };
