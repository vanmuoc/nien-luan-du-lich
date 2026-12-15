// src/shared/utils/mapLink.js
/**
 * Chuẩn hoá link bản đồ của khách sạn trước khi trả ra API công khai.
 *
 * Link do khách sạn tự nhập (`dia_chi.dc_gps`, trang hồ sơ khách sạn), nên là dữ liệu
 * người dùng — chỉ chấp nhận `http:`/`https:` để giao diện không dựng ra `javascript:`,
 * `data:`… khi gán vào `href`. Giá trị không hợp lệ ⇒ `null` (giao diện ẩn dòng bản đồ).
 */

const ALLOWED_PROTOCOLS = ['http:', 'https:'];

/**
 * @param {unknown} value
 * @returns {string|null} link đã trim, hoặc `null` nếu không phải link http(s)
 */
function normalizeMapUrl(value) {
  if (typeof value !== 'string') return null;

  const raw = value.trim();
  if (!raw) return null;

  let url;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }

  return ALLOWED_PROTOCOLS.includes(url.protocol) ? raw : null;
}

module.exports = { ALLOWED_PROTOCOLS, normalizeMapUrl };
