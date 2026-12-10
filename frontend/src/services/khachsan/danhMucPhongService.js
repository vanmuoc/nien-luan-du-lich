// src/services/khachsan/danhMucPhongService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/**
 * Danh mục phòng của khách sạn đang đăng nhập (BE-AUTH-10).
 * `data` có thể là FormData khi kèm icon.
 */
export const danhMucPhongService = {
  /** Bảng tra cứu cho dropdown (không phân trang, trần 1000 dòng ở backend). */
  getAllByKs: () => axiosClient.get('/danh-muc-phong').then(unwrap),

  /** Danh sách phân trang phía server (FE-PAG-01). */
  getPage: (params) =>
    axiosClient.get('/danh-muc-phong/page', { params }).then(unwrapPage),

  create: (formData) => axiosClient.post('/danh-muc-phong', formData).then(unwrap),
  update: (id, formData) => axiosClient.put(`/danh-muc-phong/${id}`, formData).then(unwrap),
  remove: (id) => axiosClient.delete(`/danh-muc-phong/${id}`),
};
