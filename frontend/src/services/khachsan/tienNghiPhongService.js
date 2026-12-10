import axiosClient from "../../config/axiosClient";

const tienNghiPhongService = {
  // Lấy danh sách toàn bộ ảnh/chi tiết tiện nghi của 1 phòng
  getByPhong: (phongMa) => 
    axiosClient.get('/tien-nghi-phong', { params: { phongMa } }),
  
  // Thêm ảnh/chi tiết (Dùng FormData để gửi file)
  addImage: (formData) => 
    axiosClient.post('/tien-nghi-phong', formData),
  
  // Xóa toàn bộ tiện nghi khỏi phòng
  removeTienNghi: (phongMa, tnMa) => 
    axiosClient.delete('/tien-nghi-phong', { params: { phongMa, tnMa } }),
  updateAmenityOrder: (data) => 
    axiosClient.put('/tien-nghi-phong/order-amenity', data),

  updateImageOrder: (data) => 
    axiosClient.put('/tien-nghi-phong/order-image', data),
};

export default tienNghiPhongService;