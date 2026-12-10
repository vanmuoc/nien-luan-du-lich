import axiosClient from '../../config/axiosClient';

export const trangThaiDonService = {
    getAll: () => axiosClient.get('/trang-thai-don'),
    create: (data) => axiosClient.post('/trang-thai-don', data),
    update: (id, data) => axiosClient.put(`/trang-thai-don/${id}`, data),
    delete: (id) => axiosClient.delete(`/trang-thai-don/${id}`)
};