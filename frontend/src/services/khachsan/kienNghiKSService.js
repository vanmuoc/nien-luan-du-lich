// src/services/khachsan/kienNghiKSService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/** Kiến nghị của khách sạn (UC-KS-KIENNGHI-01). */
export const kienNghiKSService = {
  getPage: (query) => axiosClient.get('/kien-nghi-ks', { params: query }).then(unwrapPage),
  getUnreadCount: () => axiosClient.get('/kien-nghi-ks/chua-doc').then(unwrap),
  getById: (id) => axiosClient.get(`/kien-nghi-ks/${id}`).then(unwrap),
  create: (formData) => axiosClient.post('/kien-nghi-ks', formData).then(unwrap),
  update: (id, formData) => axiosClient.put(`/kien-nghi-ks/${id}`, formData).then(unwrap),
  reply: (id, formData) => axiosClient.post(`/kien-nghi-ks/${id}/tra-loi`, formData).then(unwrap),
  remove: (id) => axiosClient.delete(`/kien-nghi-ks/${id}`),
};
