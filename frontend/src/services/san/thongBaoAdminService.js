// src/services/san/thongBaoAdminService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/** Thông báo admin gửi khách sạn (UC-ADM-THONGBAO-01). */
export const thongBaoAdminService = {
  getPage: (query) => axiosClient.get('/thong-bao-admin', { params: query }).then(unwrapPage),
  getById: (id) => axiosClient.get(`/thong-bao-admin/${id}`).then(unwrap),
  /** `formData`: tba_tieude, tba_noidung, ksMas (JSON), hinhAnh[], tepDinhKem[]. */
  create: (formData) => axiosClient.post('/thong-bao-admin', formData).then(unwrap),
  remove: (id) => axiosClient.delete(`/thong-bao-admin/${id}`),
};
