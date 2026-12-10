// src/services/san/trangThaiDonService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/** Trạng thái đơn (§6.6). Service trả payload đã bóc vỏ (FE-SV-03). */
export const trangThaiDonService = {
  getPage: (query) => axiosClient.get('/trang-thai-don', { params: query }).then(unwrapPage),
  lookup: () => axiosClient.get('/trang-thai-don/lookup').then(unwrap),
  getById: (id) => axiosClient.get(`/trang-thai-don/${id}`).then(unwrap),
  create: (data) => axiosClient.post('/trang-thai-don', data).then(unwrap),
  update: (id, data) => axiosClient.put(`/trang-thai-don/${id}`, data).then(unwrap),
  remove: (id) => axiosClient.delete(`/trang-thai-don/${id}`),
};

export default trangThaiDonService;
