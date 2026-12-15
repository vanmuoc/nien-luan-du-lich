// src/services/khachhang/authService.js
import axiosClient from "../../config/axiosClient";
import { unwrap } from "../../config/http";

/** Tài khoản khách hàng (UC-KH-TAIKHOAN-01). */
export const authService = {
  /** Đăng ký: trả { KH_Ma, KH_Ten, KH_Email, KH_SDT }, không trả token. */
  registerKhachHang: (payload) =>
    axiosClient.post("/auth/customer/register", payload).then(unwrap),

  /** Đăng nhập: trả { token, user }. */
  loginKhachHang: (payload) =>
    axiosClient.post("/auth/customer/login", payload).then(unwrap),
};
