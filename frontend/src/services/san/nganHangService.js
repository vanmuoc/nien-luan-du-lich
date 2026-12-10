// src/services/san/nganHangService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/**
 * Ngân hàng thanh toán (§6.6). `data` có thể là FormData khi kèm logo.
 * Service luôn trả payload đã bóc vỏ cho hook (FE-SV-03).
 */
export const nganHangService = {
  getPage: (query) => axiosClient.get('/ngan-hang', { params: query }).then(unwrapPage),
  lookup: () => axiosClient.get('/ngan-hang/lookup').then(unwrap),
  getById: (id) => axiosClient.get(`/ngan-hang/${id}`).then(unwrap),
  create: (data) => axiosClient.post('/ngan-hang', data).then(unwrap),
  update: (id, data) => axiosClient.put(`/ngan-hang/${id}`, data).then(unwrap),
  remove: (id) => axiosClient.delete(`/ngan-hang/${id}`),
};

export default nganHangService;
