// frontend/src/services/khachsan/maGiamGiaKhachSanService.js
import axiosClient from "../../config/axiosClient";

const maGiamGiaKhachSanService = {
  getAllByKs: (ksMa) => {
    return axiosClient.get("/ma-giam-gia-khachsan", { params: { ksMa } });
  },
  create: (data) => {
    return axiosClient.post("/ma-giam-gia-khachsan", data);
  },
  update: (id, data) => {
    return axiosClient.put(`/ma-giam-gia-khachsan/${id}`, data);
  },
  delete: (id) => {
    return axiosClient.delete(`/ma-giam-gia-khachsan/${id}`);
  },
};

export default maGiamGiaKhachSanService;