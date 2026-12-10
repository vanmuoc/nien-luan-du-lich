import axiosClient from "../../config/axiosClient";

const tangService = {
  getAllByKhu: (khuMa) => axiosClient.get('/tang', { params: { khuMa } }),
  create: (data) => axiosClient.post('/tang', data),
  createBulk: (data) => axiosClient.post('/tang/bulk', data), // THÊM DÒNG NÀY
  updateOrder: (id, thu_tu) => axiosClient.put(`/tang/${id}/order`, { thu_tu }), // ✅ Thêm
  delete: (id) => axiosClient.delete(`/tang/${id}`),
};

export default tangService;