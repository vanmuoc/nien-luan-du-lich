// frontend/src/services/khachsan/phongService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

export const phongService = {
  /** Phòng theo tầng (phân trang không cần vì mỗi tầng ít phòng). */
  getAllByTang: (tangStt) =>
    axiosClient.get('/phong', { params: { tangStt } }).then(unwrap),

  /** Danh sách phòng phân trang phía server (FE-PAG-01). */
  getPage: (params) => axiosClient.get('/phong/page', { params }).then(unwrapPage),

  create: (data) => axiosClient.post('/phong', data).then(unwrap),
  update: (id, data) => axiosClient.put(`/phong/${id}`, data).then(unwrap),
  remove: (id) => axiosClient.delete(`/phong/${id}`).then(unwrap),
  submitForApproval: (id, yeu_cau_ks) =>
    axiosClient.put(`/phong/${id}/submit`, { yeu_cau_ks }).then(unwrap),

  uploadImage: (formData) => axiosClient.post('/phong/upload-image', formData).then(unwrap),
  bulkUpdateGia: (data) => axiosClient.post('/phong/bulk-gia', data).then(unwrap),
  bulkUpdateTienNghi: (formData) =>
    axiosClient.post('/phong/bulk-tien-nghi', formData).then(unwrap),
  getByKhachSan: (ksMa, params) =>
    axiosClient.get(`/phong/by-khachsan/${ksMa}`, { params }).then(unwrapPage),
};
