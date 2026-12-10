// src/services/san/xaService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

export const xaService = {
  getPage: (params) => axiosClient.get('/xa', { params }).then(unwrapPage),
  getAll: (thMa) => axiosClient.get('/xa/lookup', { params: { th_ma: thMa } }).then(unwrap),
  getById: (id) => axiosClient.get(`/xa/${id}`).then(unwrap),
  create: (payload) => axiosClient.post('/xa', payload).then(unwrap),
  update: (id, payload) => axiosClient.put(`/xa/${id}`, payload).then(unwrap),
  remove: (id) => axiosClient.delete(`/xa/${id}`).then(unwrap),
};
