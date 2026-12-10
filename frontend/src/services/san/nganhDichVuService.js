// src/services/san/nganhDichVuService.js
import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

/** Ngành dịch vụ đa cấp (danh mục dùng chung của sàn). */
export const nganhDichVuService = {
  getTree: () => axiosClient.get('/nganh-dich-vu').then(unwrap),
  getLeafNodes: () => axiosClient.get('/nganh-dich-vu/leaf').then(unwrap),
  getById: (id) => axiosClient.get(`/nganh-dich-vu/${id}`).then(unwrap),
  create: (data) => axiosClient.post('/nganh-dich-vu', data).then(unwrap),
  update: (id, data) => axiosClient.put(`/nganh-dich-vu/${id}`, data).then(unwrap),
  remove: (id) => axiosClient.delete(`/nganh-dich-vu/${id}`),
};
