// src/services/san/khachSanService.js
import axiosClient from '../../config/axiosClient';
import { unwrapPage } from '../../config/http';

/** Danh sách khách sạn cho admin (chỉ đọc). */
export const khachSanService = {
  getPage: (query) => axiosClient.get('/khachsan/all', { params: query }).then(unwrapPage),
};
