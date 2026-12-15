// src/services/khachsan/dichVuKSService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

const BASE = '/dich-vu-ks';

/**
 * Dịch vụ của khách sạn đang đăng nhập (BE-AUTH-10).
 * Ảnh/giá là tài nguyên con của một dịch vụ (UC-KS-DICHVUKS-01).
 */
export const dichVuKSService = {
  /** Danh sách phân trang phía server (FE-PAG-01). */
  getPage: (params) => axiosClient.get(`${BASE}/page`, { params }).then(unwrapPage),
  getById: (id) => axiosClient.get(`${BASE}/${id}`).then(unwrap),
  create: (data) => axiosClient.post(BASE, data).then(unwrap),
  update: (id, data) => axiosClient.put(`${BASE}/${id}`, data).then(unwrap),
  remove: (id) => axiosClient.delete(`${BASE}/${id}`),

  /** Tồn theo ngày (chỉ đọc) — UC-KH-DATPHONG-02. */
  getTon: (id, soNgay = 7) =>
    axiosClient.get(`${BASE}/${id}/ton`, { params: { soNgay } }).then(unwrap),

  hinhAnh: {
    list: (id) => axiosClient.get(`${BASE}/${id}/hinh-anh`).then(unwrap),
    create: (id, data) => axiosClient.post(`${BASE}/${id}/hinh-anh`, data).then(unwrap),
    update: (id, imageId, data) =>
      axiosClient.put(`${BASE}/${id}/hinh-anh/${imageId}`, data).then(unwrap),
    remove: (id, imageId) => axiosClient.delete(`${BASE}/${id}/hinh-anh/${imageId}`),
  },

  gia: {
    list: (id) => axiosClient.get(`${BASE}/${id}/gia`).then(unwrap),
    create: (id, data) => axiosClient.post(`${BASE}/${id}/gia`, data).then(unwrap),
    update: (id, priceId, data) =>
      axiosClient.put(`${BASE}/${id}/gia/${priceId}`, data).then(unwrap),
    remove: (id, priceId) => axiosClient.delete(`${BASE}/${id}/gia/${priceId}`),
  },
};
