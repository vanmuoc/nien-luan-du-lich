// src/services/khachsan/hinhAnhKhachSanService.js
import axiosClient from "../../config/axiosClient";
import { unwrap } from "../../config/http";

/**
 * Ảnh giới thiệu của khách sạn đang đăng nhập (UC-KS-HINHANHKS-01).
 * Đổi ảnh khách sạn **không cần duyệt lại** — ảnh hiện ngay trên trang công khai.
 */
export const hinhAnhKhachSanService = {
  /** Danh sách ảnh của khách sạn (ảnh chính đứng đầu theo thứ tự khách sạn đặt). */
  getAll: () => axiosClient.get("/hinh-anh-khach-san").then(unwrap),

  /** Thêm nhiều ảnh: FormData gồm `images` (nhiều file) + `metadata` (JSON). */
  add: (formData) =>
    axiosClient.post("/hinh-anh-khach-san", formData).then(unwrap),

  /** Sửa mô tả hoặc đặt ảnh chính. */
  update: (id, data) =>
    axiosClient.put(`/hinh-anh-khach-san/${id}`, data).then(unwrap),

  /** Đổi thứ tự ảnh: `{ items: [{ haks_ma, haks_sothutu }] }`. */
  updateOrder: (data) =>
    axiosClient.put("/hinh-anh-khach-san/order", data).then(unwrap),

  remove: (id) => axiosClient.delete(`/hinh-anh-khach-san/${id}`).then(unwrap),
};
