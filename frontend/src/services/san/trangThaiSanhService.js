// src/services/san/trangThaiSanhService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/** Trạng thái sảnh (§6.6). Service trả payload đã bóc vỏ (FE-SV-03). */
export const trangThaiSanhService = {
  getPage: (query) => axiosClient.get('/trang-thai-sanh', { params: query }).then(unwrapPage),
  lookup: () => axiosClient.get('/trang-thai-sanh/lookup').then(unwrap),
  getById: (id) => axiosClient.get(`/trang-thai-sanh/${id}`).then(unwrap),
  create: (data) => axiosClient.post('/trang-thai-sanh', data).then(unwrap),
  update: (id, data) => axiosClient.put(`/trang-thai-sanh/${id}`, data).then(unwrap),
  remove: (id) => axiosClient.delete(`/trang-thai-sanh/${id}`),
};

export default trangThaiSanhService;
