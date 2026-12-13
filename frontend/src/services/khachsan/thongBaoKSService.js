// src/services/khachsan/thongBaoKSService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/** Hộp thư thông báo của khách sạn (UC-KS-THONGBAO-01). */
export const thongBaoKSService = {
  getPage: (query) => axiosClient.get('/thong-bao-ks', { params: query }).then(unwrapPage),
  getById: (id) => axiosClient.get(`/thong-bao-ks/${id}`).then(unwrap),
  getUnreadCount: () => axiosClient.get('/thong-bao-ks/chua-doc').then(unwrap),
  markRead: (id) => axiosClient.patch(`/thong-bao-ks/${id}/da-xem`).then(unwrap),
  markAllRead: () => axiosClient.patch('/thong-bao-ks/da-xem-tat-ca').then(unwrap),
};
