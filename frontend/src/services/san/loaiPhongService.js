// src/services/san/loaiPhongService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/** Loại phòng (§6.6). Service trả payload đã bóc vỏ (FE-SV-03). */
export const loaiPhongService = {
  getPage: (query) => axiosClient.get('/loai-phong', { params: query }).then(unwrapPage),
  lookup: () => axiosClient.get('/loai-phong/lookup').then(unwrap),
  getById: (id) => axiosClient.get(`/loai-phong/${id}`).then(unwrap),
  create: (data) => axiosClient.post('/loai-phong', data).then(unwrap),
  update: (id, data) => axiosClient.put(`/loai-phong/${id}`, data).then(unwrap),
  remove: (id) => axiosClient.delete(`/loai-phong/${id}`),
};

export default loaiPhongService;
