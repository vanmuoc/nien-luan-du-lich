// frontend/src/services/san/tienNghiService.js
import axiosClient from '../../config/axiosClient';

const loaiPhongService = {
  getAll: () => axiosClient.get('/loai-phong'),
  create: (data) => axiosClient.post('/loai-phong', data),
  update: (id, data) => axiosClient.put(`/loai-phong/${id}`, data),
  delete: (id) => axiosClient.delete(`/loai-phong/${id}`),
};

export default loaiPhongService;