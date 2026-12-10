// frontend/src/services/khachsan/danhMucDichVuKSService.js
import axiosClient from '../../config/axiosClient';

const danhMucDichVuKSService = {
  getAllByKs: (ksMa) =>
    axiosClient.get('/danh-muc-dich-vu-ks', { params: { ksMa } }),

  create: (formData) => axiosClient.post('/danh-muc-dich-vu-ks', formData),

  update: (id, formData) =>
    axiosClient.put(`/danh-muc-dich-vu-ks/${id}`, formData),

  delete: (id) => axiosClient.delete(`/danh-muc-dich-vu-ks/${id}`),
};

export default danhMucDichVuKSService;