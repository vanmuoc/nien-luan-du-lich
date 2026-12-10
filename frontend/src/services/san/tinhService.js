// src/services/san/tinhService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

export const tinhService = {
  getPage: (params) => axiosClient.get('/tinh', { params }).then(unwrapPage),
  getAll: () => axiosClient.get('/tinh/lookup').then(unwrap),
  getById: (id) => axiosClient.get(`/tinh/${id}`).then(unwrap),
  create: (payload) => axiosClient.post('/tinh', payload).then(unwrap),
  update: (id, payload) => axiosClient.put(`/tinh/${id}`, payload).then(unwrap),
  remove: (id) => axiosClient.delete(`/tinh/${id}`).then(unwrap),
};
