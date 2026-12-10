import axiosClient from '../../config/axiosClient';

export const trangThaiPhongService = {
    getAll: () => axiosClient.get('/trang-thai-phong'),
    create: (data) => axiosClient.post('/trang-thai-phong', data),
    update: (id, data) => axiosClient.put(`/trang-thai-phong/${id}`, data),
    delete: (id) => axiosClient.delete(`/trang-thai-phong/${id}`)
};