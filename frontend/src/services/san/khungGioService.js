import axiosClient from "../../config/axiosClient";

const khungGioService = {
  // Thêm _t: Date.now() để ép trình duyệt gọi API mới, không dùng Cache
  getAll: (ksMa) => axiosClient.get('/khung-gio', { params: { ksMa, _t: Date.now() } }),
  
  create: (data) => axiosClient.post('/khung-gio', data),
  update: (id, data) => axiosClient.put(`/khung-gio/${id}`, data),
  delete: (id) => axiosClient.delete(`/khung-gio/${id}`),
};

export default khungGioService;