// src/services/san/trangThaiPhongService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/** Trạng thái phòng (§6.6). Service trả payload đã bóc vỏ (FE-SV-03). */
export const trangThaiPhongService = {
  getPage: (query) => axiosClient.get('/trang-thai-phong', { params: query }).then(unwrapPage),
  lookup: () => axiosClient.get('/trang-thai-phong/lookup').then(unwrap),
  getById: (id) => axiosClient.get(`/trang-thai-phong/${id}`).then(unwrap),
  create: (data) => axiosClient.post('/trang-thai-phong', data).then(unwrap),
  update: (id, data) => axiosClient.put(`/trang-thai-phong/${id}`, data).then(unwrap),
  remove: (id) => axiosClient.delete(`/trang-thai-phong/${id}`),
};

export default trangThaiPhongService;
