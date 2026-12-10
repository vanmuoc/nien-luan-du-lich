import axiosClient from "../../config/axiosClient";

const phongService = {
  // Lấy phòng theo tầng (cũ)
  getAllByTang: (tangStt) => axiosClient.get('/phong', { params: { tangStt } }),
  
  // Lấy TẤT CẢ phòng (mới thêm - dùng cho trang Quản lý tổng hợp)
  getAllRooms: () => axiosClient.get('/phong/all'),

  create: (data) => axiosClient.post('/phong', data),
  update: (id, data) => axiosClient.put(`/phong/${id}`, data),
  delete: (id) => axiosClient.delete(`/phong/${id}`),
  submitForApproval: (id, yeu_cau_ks) => axiosClient.put(`/phong/${id}/submit`, { yeu_cau_ks }),
  
  uploadImage: (formData) => axiosClient.post('/phong/upload-image', formData),
bulkUpdateGia: (data) => axiosClient.post('/phong/bulk-gia', data),
  bulkUpdateTienNghi: (formData) => axiosClient.post('/phong/bulk-tien-nghi', formData),
  getByKhachSan: (ksMa) => axiosClient.get(`/phong/by-khachsan/${ksMa}`), // ✅ Thêm dòng này


};

export default phongService;