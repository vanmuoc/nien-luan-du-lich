// frontend/src/services/khachsan/phongService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

export const phongService = {
  /** Phòng theo tầng (tương thích cũ — trang tầng dùng `getPage` phân trang). */
  getAllByTang: (tangStt) =>
    axiosClient.get('/phong', { params: { tangStt } }).then(unwrap),

  /** Danh sách phòng phân trang phía server (FE-PAG-01). */
  getPage: (params) => axiosClient.get('/phong/page', { params }).then(unwrapPage),

  /** Ba badge dashboard của tầng (UC-KS-PHONG-01). */
  getStatsByTang: (tangStt) =>
    axiosClient.get('/phong/thong-ke', { params: { tangStt } }).then(unwrap),

  /** Đếm phòng theo khu + tầng cho cây Khu → Tầng (UC-KS-PHONG-02). */
  getTreeStats: () => axiosClient.get('/phong/thong-ke-khu').then(unwrap),

  /** Chi tiết phòng + phòng cha/con (UC-KS-PHONG-01). */
  getById: (id) => axiosClient.get(`/phong/${id}`).then(unwrap),

  create: (data) => axiosClient.post('/phong', data).then(unwrap),
  update: (id, data) => axiosClient.put(`/phong/${id}`, data).then(unwrap),
  remove: (id) => axiosClient.delete(`/phong/${id}`).then(unwrap),
  submitForApproval: (id, yeu_cau_ks) =>
    axiosClient.put(`/phong/${id}/submit`, { yeu_cau_ks }).then(unwrap),

  uploadImage: (formData) => axiosClient.post('/phong/upload-image', formData).then(unwrap),
  /** Khung giờ + giá mặc định tại ngày áp dụng của các phòng đang chọn (UC-KS-PHONG-02). */
  getBulkGiaSummary: (phongMas, ngay) =>
    axiosClient
      .get('/phong/bulk-gia/summary', {
        params: { phongMas: phongMas.join(','), ...(ngay ? { ngay } : {}) },
      })
      .then(unwrap),
  bulkUpdateGia: (data) => axiosClient.post('/phong/bulk-gia', data).then(unwrap),
  bulkUpdateTienNghi: (formData) =>
    axiosClient.post('/phong/bulk-tien-nghi', formData).then(unwrap),
  getByKhachSan: (ksMa, params) =>
    axiosClient.get(`/phong/by-khachsan/${ksMa}`, { params }).then(unwrapPage),
  /** Số liệu thanh lọc phòng của một khách sạn (UC-ADM-KHACHSAN-02). */
  getBoLoc: (ksMa, ngay) =>
    axiosClient
      .get(`/phong/by-khachsan/${ksMa}/bo-loc`, { params: ngay ? { ngay } : {} })
      .then(unwrap),
};
