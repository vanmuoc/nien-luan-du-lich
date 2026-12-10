import axiosClient from '../../config/axiosClient';

const profileService = {
  getProfile: (id) => axiosClient.get(`/auth/profile/${id}`),
  updateProfile: (id, data) => axiosClient.put(`/auth/profile/${id}`, data),
  getAddress: (id) => axiosClient.get(`/auth/address/${id}`),
  updateAddress: (id, data) => axiosClient.put(`/auth/address/${id}`, data),

};

export default profileService;