// frontend/src/services/khachsan/profileService.js
import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

export const profileService = {
  // `:id` vẫn giữ trên URL cho tương thích; backend dùng id trong token (BE-AUTH-10).
  getProfile: (id) => axiosClient.get(`/auth/profile/${id}`).then(unwrap),
  updateProfile: (id, data) => axiosClient.put(`/auth/profile/${id}`, data).then(unwrap),
  getAddress: (id) => axiosClient.get(`/auth/address/${id}`).then(unwrap),
  updateAddress: (id, data) => axiosClient.put(`/auth/address/${id}`, data).then(unwrap),
};
