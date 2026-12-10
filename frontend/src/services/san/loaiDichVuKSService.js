// src/services/san/loaiDichVuKSService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/** Loại dịch vụ khách sạn (§6.6). Service trả payload đã bóc vỏ (FE-SV-03). */
export const loaiDichVuKSService = {
  getPage: (query) => axiosClient.get('/loai-dich-vu-ks', { params: query }).then(unwrapPage),
  lookup: () => axiosClient.get('/loai-dich-vu-ks/lookup').then(unwrap),
  getById: (id) => axiosClient.get(`/loai-dich-vu-ks/${id}`).then(unwrap),
  create: (data) => axiosClient.post('/loai-dich-vu-ks', data).then(unwrap),
  update: (id, data) => axiosClient.put(`/loai-dich-vu-ks/${id}`, data).then(unwrap),
  remove: (id) => axiosClient.delete(`/loai-dich-vu-ks/${id}`),
};

export default loaiDichVuKSService;
