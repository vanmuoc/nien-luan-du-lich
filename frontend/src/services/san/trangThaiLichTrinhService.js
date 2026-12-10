// src/services/san/trangThaiLichTrinhService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/**
 * Trạng thái lịch trình (§6.6). `data` có thể là FormData khi kèm icon.
 * Service trả payload đã bóc vỏ (FE-SV-03).
 */
export const trangThaiLichTrinhService = {
  getPage: (query) => axiosClient.get('/trang-thai-lich-trinh', { params: query }).then(unwrapPage),
  lookup: () => axiosClient.get('/trang-thai-lich-trinh/lookup').then(unwrap),
  getById: (id) => axiosClient.get(`/trang-thai-lich-trinh/${id}`).then(unwrap),
  create: (data) => axiosClient.post('/trang-thai-lich-trinh', data).then(unwrap),
  update: (id, data) => axiosClient.put(`/trang-thai-lich-trinh/${id}`, data).then(unwrap),
  remove: (id) => axiosClient.delete(`/trang-thai-lich-trinh/${id}`),
};

export default trangThaiLichTrinhService;
