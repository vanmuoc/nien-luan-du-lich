// src/services/khachhang/accountService.js
import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

/** Trang tài khoản khách hàng (UC-KH-TAIKHOAN-02) — id lấy từ token ở backend. */
export const accountService = {
  getProfile: () => axiosClient.get('/auth/customer/profile').then(unwrap),
  updateProfile: (payload) => axiosClient.put('/auth/customer/profile', payload).then(unwrap),
  changePassword: (payload) => axiosClient.put('/auth/customer/password', payload).then(unwrap),
  updateAddress: (payload) => axiosClient.put('/auth/customer/address', payload).then(unwrap),
};
