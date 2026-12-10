import axiosClient from "../../config/axiosClient";

const khuService = {
  getAllByKs: (ksMa) => axiosClient.get('/khu', { params: { ksMa } }),
  create: (data) => axiosClient.post('/khu', data),
  update: (id, data) => axiosClient.put(`/khu/${id}`, data),
  delete: (id) => axiosClient.delete(`/khu/${id}`),
};

export default khuService;