import axiosClient from '../../config/axiosClient';

export const trangThaiSanhService = {
    getAll: () => axiosClient.get('/trang-thai-sanh'),
    create: (data) => axiosClient.post('/trang-thai-sanh', data),
    update: (id, data) => axiosClient.put(`/trang-thai-sanh/${id}`, data),
    delete: (id) => axiosClient.delete(`/trang-thai-sanh/${id}`)
};