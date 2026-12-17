// src/shared/utils/boDauTiengViet.js
/**
 * Bỏ dấu tiếng Việt để so khớp từ khoá không dấu (UC-KH-TIMKIEM-01).
 *
 * PostgreSQL của repo không cài extension `unaccent` và không được thêm DDL, nên việc
 * so khớp "nha trang" ≈ "Nha Trang" làm ở tầng service bằng hàm thuần này.
 * `normalize('NFD')` tách nguyên âm thành ký tự gốc + dấu tổ hợp rồi xoá dấu;
 * `đ`/`Đ` không tách được bằng NFD nên phải thay riêng.
 *
 * Chỉ dùng để **so khớp**, không dùng để hiển thị: kết quả trả về luôn là chữ thường.
 */

/**
 * @param {unknown} value chuỗi cần chuẩn hoá (null/undefined ⇒ '')
 * @returns {string} chữ thường, không dấu, khoảng trắng đã gộp
 */
function boDauTiengViet(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

module.exports = { boDauTiengViet };
