// src/config/assets.js
// Địa chỉ backend suy ra từ baseURL của axiosClient (FE-CFG-02).
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

/** Gốc backend, ví dụ `http://localhost:8080` (bỏ hậu tố `/api`). */
export const BACKEND_URL = API_URL.replace(/\/api\/?$/, '');

/**
 * Ghép đường dẫn tĩnh backend (`/uploads/...`) thành URL đầy đủ.
 * Trả chuỗi rỗng khi không có ảnh để component không render thẻ img rỗng.
 *
 * @param {string|null|undefined} path
 * @returns {string}
 */
export const assetUrl = (path) => {
  if (!path || typeof path !== 'string') return '';
  if (/^https?:\/\//i.test(path) || path.startsWith('blob:') || path.startsWith('data:')) {
    return path;
  }
  return `${BACKEND_URL}${path.startsWith('/') ? '' : '/'}${path}`;
};
