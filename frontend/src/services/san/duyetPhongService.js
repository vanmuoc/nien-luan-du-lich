import axiosClient from "../../config/axiosClient";

const duyetPhongService = {
  getAll: () => axiosClient.get('/duyet-phong'),
  updateStatus: (id, data) => axiosClient.put(`/duyet-phong/${id}/status`, data),
};

export default duyetPhongService;