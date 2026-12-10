// frontend/src/services/khachsan/danhMucPhongService.js
import axiosClient from '../../config/axiosClient';

const danhMucPhongService = {
  // Lấy danh sách danh mục phòng của 1 khách sạn
  getAllByKs: (ksMa) =>
    axiosClient.get('/danh-muc-phong', { params: { ksMa } }),

  // Tạo mới — nhận FormData (có thể chứa iconFile)
  create: (formData) => axiosClient.post('/danh-muc-phong', formData),

  // Cập nhật — nhận FormData
  update: (id, formData) =>
    axiosClient.put(`/danh-muc-phong/${id}`, formData),

  // Xóa
  delete: (id) => axiosClient.delete(`/danh-muc-phong/${id}`),
};

export default danhMucPhongService;