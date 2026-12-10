// src/shared/utils/search.js
/**
 * Bọc từ khoá thành mẫu LIKE an toàn (API-09).
 * Thoát `\`, `%`, `_` để người dùng không tự tạo wildcard.
 *
 * @param {string} keyword
 * @returns {string|null} null khi từ khoá rỗng
 */
function likePattern(keyword) {
  const text = String(keyword ?? '').trim();
  if (!text) return null;
  return `%${text.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

module.exports = { likePattern };
