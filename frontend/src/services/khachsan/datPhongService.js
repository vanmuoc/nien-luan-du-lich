// src/services/khachsan/datPhongService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/**
 * Khách sạn xem đơn khách đặt (UC-KS-DONHANG-01). Chỉ đọc.
 * `ks_ma` lấy từ token ở backend (SEC-10) — FE không gửi lên.
 */
export const datPhongKSService = {
  /** `{ page, pageSize, q, ttd }` ⇒ `{ data, meta }` (phân trang phía server). */
  getPage: (query) => axiosClient.get('/dat-phong-ks', { params: query }).then(unwrapPage),

  /** Chi tiết một đơn của khách sạn; đơn của khách sạn khác ⇒ 404. */
  getById: (hdksMa) =>
    axiosClient.get(`/dat-phong-ks/${encodeURIComponent(hdksMa)}`).then(unwrap),
};
