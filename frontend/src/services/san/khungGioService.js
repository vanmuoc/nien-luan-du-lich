// frontend/src/services/san/khungGioService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

export const khungGioService = {
  /** Khung giờ của khách sạn đang đăng nhập; `ks_ma` lấy từ token ở backend. */
  getAll: () => axiosClient.get('/khung-gio').then(unwrap),

  /** Danh sách phân trang phía server (FE-PAG-01). */
  getPage: (params) => axiosClient.get('/khung-gio/page', { params }).then(unwrapPage),

  create: (data) => axiosClient.post('/khung-gio', data).then(unwrap),
  update: (id, data) => axiosClient.put(`/khung-gio/${id}`, data).then(unwrap),
  remove: (id) => axiosClient.delete(`/khung-gio/${id}`),
};
