import axiosClient from '../../config/axiosClient';

export const authService = {
    // API Đăng nhập
    loginHotel: (data) => {
        return axiosClient.post('/auth/hotel/login', data);
    },

    // API Đăng ký
    registerHotel: (data) => {
        return axiosClient.post('/auth/hotel/register', data);
    }
};