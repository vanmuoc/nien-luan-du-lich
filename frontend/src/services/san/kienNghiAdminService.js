// src/services/san/kienNghiAdminService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/** Kiến nghị khách sạn dành cho quản trị sàn (UC-ADM-KIENNGHI-01). */
export const kienNghiAdminService = {
  getPage: (query) => axiosClient.get('/kien-nghi-admin', { params: query }).then(unwrapPage),
  getUnreadCount: () => axiosClient.get('/kien-nghi-admin/chua-doc').then(unwrap),
  getById: (id) => axiosClient.get(`/kien-nghi-admin/${id}`).then(unwrap),
  reply: (id, formData) =>
    axiosClient.post(`/kien-nghi-admin/${id}/tra-loi`, formData).then(unwrap),
  close: (id) => axiosClient.patch(`/kien-nghi-admin/${id}/dong`).then(unwrap),
};
