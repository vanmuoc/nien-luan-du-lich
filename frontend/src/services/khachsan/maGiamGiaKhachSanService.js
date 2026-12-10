// frontend/src/services/khachsan/maGiamGiaKhachSanService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

export const maGiamGiaKhachSanService = {
  /** Danh sách phân trang phía server (FE-PAG-01); `ks_ma` lấy từ token. */
  getPage: (params) => axiosClient.get('/ma-giam-gia-khachsan', { params }).then(unwrapPage),

  create: (data) => axiosClient.post('/ma-giam-gia-khachsan', data).then(unwrap),
  update: (id, data) => axiosClient.put(`/ma-giam-gia-khachsan/${id}`, data).then(unwrap),
  remove: (id) => axiosClient.delete(`/ma-giam-gia-khachsan/${id}`).then(unwrap),
};
