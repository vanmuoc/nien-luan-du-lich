import axiosClient from '../../config/axiosClient';

export const TrangThaiLichTrinhService = {
    getAll: () => axiosClient.get('/trang-thai-lich-trinh'),
    // Chỉ cần truyền FormData vào, không cần cấu hình gì thêm
    create: (formData) => axiosClient.post('/trang-thai-lich-trinh', formData),
    update: (id, formData) => axiosClient.put(`/trang-thai-lich-trinh/${id}`, formData),
    delete: (id) => axiosClient.delete(`/trang-thai-lich-trinh/${id}`)
};