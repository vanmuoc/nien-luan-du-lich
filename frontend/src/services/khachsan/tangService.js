// src/services/khachsan/tangService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/** Tầng thuộc khu của khách sạn đang đăng nhập (BE-AUTH-10). */
export const tangService = {
  /** Bảng tra cứu cho dropdown (không phân trang, trần 1000 dòng). */
  getAllByKhu: (khuMa) => axiosClient.get('/tang', { params: { khuMa } }).then(unwrap),

  /** Danh sách phân trang phía server theo khu (FE-PAG-01). */
  getPage: (params) => axiosClient.get('/tang/page', { params }).then(unwrapPage),

  /** Chi tiết một tầng kèm tên khu. */
  getById: (id) => axiosClient.get(`/tang/${id}`).then(unwrap),

  create: (data) => axiosClient.post('/tang', data).then(unwrap),
  createBulk: (data) => axiosClient.post('/tang/bulk', data).then(unwrap),
  update: (id, data) => axiosClient.put(`/tang/${id}`, data).then(unwrap),
  updateOrder: (id, thuTu) =>
    axiosClient.put(`/tang/${id}/order`, { thu_tu: thuTu }).then(unwrap),
  remove: (id) => axiosClient.delete(`/tang/${id}`),
};
