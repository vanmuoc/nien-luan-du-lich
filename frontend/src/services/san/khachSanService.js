// src/services/san/khachSanService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/** Danh sách khách sạn cho admin (chỉ đọc). */
export const khachSanService = {
  getPage: (query) => axiosClient.get('/khachsan/all', { params: query }).then(unwrapPage),
  /** Bảng tra cứu khách sạn của một xã cho dropdown lọc. */
  getLookup: (xaMa) =>
    axiosClient.get('/khachsan/lookup', { params: { xa_ma: xaMa } }).then(unwrap),
};
