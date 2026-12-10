// src/services/san/phiChiecKhauService.js
import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

/**
 * Phí chiết khấu theo ngành hàng của sàn đang đăng nhập.
 * `stmdtl_ma` do backend lấy từ token, client không gửi.
 */
export const phiChiecKhauService = {
  getTable: () => axiosClient.get('/phi-chiec-khau').then(unwrap),
  setFee: (ndvMa, phantram) =>
    axiosClient.put(`/phi-chiec-khau/${ndvMa}/fee`, { pcks_phantram: phantram }).then(unwrap),
};
