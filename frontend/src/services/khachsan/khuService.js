// src/services/khachsan/khuService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/**
 * Khu (khu vực) của khách sạn đang đăng nhập. `ks_ma` do backend lấy từ token
 * nên không truyền lên (BE-AUTH-10, FE-SV-03).
 */
export const khuService = {
  getAllByKs: () => axiosClient.get('/khu').then(unwrap),

  /** Danh sách phân trang phía server (FE-PAG-01). */
  getPage: (params) => axiosClient.get('/khu/page', { params }).then(unwrapPage),

  create: (data) => axiosClient.post('/khu', data).then(unwrap),
  update: (id, data) => axiosClient.put(`/khu/${id}`, data).then(unwrap),
  remove: (id) => axiosClient.delete(`/khu/${id}`),
};
