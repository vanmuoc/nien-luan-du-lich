// frontend/src/services/khachsan/hinhAnhPhongService.js
import axiosClient from "../../config/axiosClient";
import { unwrap } from "../../config/http";

export const hinhAnhPhongService = {
  /** Ảnh hiệu lực của phòng (phòng vật lý đọc của phòng đại diện). */
  getByPhong: (phongMa) =>
    axiosClient
      .get("/hinh-anh-phong", { params: { phongMa } })
      .then(unwrap),

  /** Upload một ảnh tạm khi tạo phòng, trả URL tĩnh. */
  upload: (formData) =>
    axiosClient.post("/hinh-anh-phong/upload", formData).then(unwrap),

  add: (formData) =>
    axiosClient.post("/hinh-anh-phong", formData).then(unwrap),

  update: (id, data) =>
    axiosClient.put(`/hinh-anh-phong/${id}`, data).then(unwrap),

  updateOrder: (data) =>
    axiosClient.put("/hinh-anh-phong/order", data).then(unwrap),

  remove: (id) => axiosClient.delete(`/hinh-anh-phong/${id}`).then(unwrap),
};
