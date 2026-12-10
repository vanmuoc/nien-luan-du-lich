import axiosClient from '../../config/axiosClient';

const loaiDichVuKSService = {
  getAll: () => axiosClient.get('/loai-dich-vu-ks'),
  create: (data) => axiosClient.post('/loai-dich-vu-ks', data),
  update: (id, data) => axiosClient.put(`/loai-dich-vu-ks/${id}`, data),
  delete: (id) => axiosClient.delete(`/loai-dich-vu-ks/${id}`),
};

export default loaiDichVuKSService;