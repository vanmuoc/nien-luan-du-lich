// src/services/san/duyetPhongService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/** Duyệt phòng do khách sạn gửi lên (chỉ admin). */
export const duyetPhongService = {
  getPage: (query) => axiosClient.get('/duyet-phong', { params: query }).then(unwrapPage),
  getDetail: (id) => axiosClient.get(`/duyet-phong/${id}/chi-tiet`).then(unwrap),
  updateStatus: (id, data) => axiosClient.put(`/duyet-phong/${id}/status`, data).then(unwrap),
};
