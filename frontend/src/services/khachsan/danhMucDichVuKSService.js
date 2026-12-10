// src/services/khachsan/danhMucDichVuKSService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/**
 * Danh mục dịch vụ của khách sạn đang đăng nhập (BE-AUTH-10).
 * `data` có thể là FormData khi kèm icon.
 */
export const danhMucDichVuKSService = {
  /** Bảng tra cứu cho dropdown (không phân trang, trần 1000 dòng ở backend). */
  getAllByKs: () => axiosClient.get('/danh-muc-dich-vu-ks').then(unwrap),

  /** Danh sách phân trang phía server (FE-PAG-01). */
  getPage: (params) =>
    axiosClient.get('/danh-muc-dich-vu-ks/page', { params }).then(unwrapPage),

  create: (formData) => axiosClient.post('/danh-muc-dich-vu-ks', formData).then(unwrap),
  update: (id, formData) => axiosClient.put(`/danh-muc-dich-vu-ks/${id}`, formData).then(unwrap),
  remove: (id) => axiosClient.delete(`/danh-muc-dich-vu-ks/${id}`),
};
