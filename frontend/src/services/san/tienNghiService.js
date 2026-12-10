// src/services/san/tienNghiService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/** Tiện nghi phòng/sảnh (§6.6). Service trả payload đã bóc vỏ (FE-SV-03). */
export const tienNghiService = {
  getPage: (query) => axiosClient.get('/tien-nghi', { params: query }).then(unwrapPage),
  lookup: () => axiosClient.get('/tien-nghi/lookup').then(unwrap),
  getById: (id) => axiosClient.get(`/tien-nghi/${id}`).then(unwrap),
  create: (data) => axiosClient.post('/tien-nghi', data).then(unwrap),
  update: (id, data) => axiosClient.put(`/tien-nghi/${id}`, data).then(unwrap),
  remove: (id) => axiosClient.delete(`/tien-nghi/${id}`),
};

export default tienNghiService;
