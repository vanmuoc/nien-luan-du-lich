// src/services/san/maGiamGiaSanService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/**
 * Mã giảm giá của sàn (§6.6). `data` có thể là FormData khi kèm ảnh.
 * Mã do backend sinh, client không gửi `mgg_san_ma`.
 */
export const maGiamGiaSanService = {
  getPage: (query) => axiosClient.get('/ma-giam-gia-san', { params: query }).then(unwrapPage),
  getById: (id) => axiosClient.get(`/ma-giam-gia-san/${id}`).then(unwrap),
  create: (data) => axiosClient.post('/ma-giam-gia-san', data).then(unwrap),
  update: (id, data) => axiosClient.put(`/ma-giam-gia-san/${id}`, data).then(unwrap),
  remove: (id) => axiosClient.delete(`/ma-giam-gia-san/${id}`),
};
