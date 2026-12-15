// src/routes/AuthRoutes.jsx
import { lazy } from "react";
import { Navigate, Route } from "react-router-dom";
import { lazyPage } from "./lazyPage";

// Trang đăng nhập/đăng ký: tách chunk riêng (FE-LZY-01)
const AdminLogin = lazy(() => import("../pages/auth/admin/Login"));
const AdminRegister = lazy(() => import("../pages/auth/admin/Register"));
const HotelLogin = lazy(() => import("../pages/auth/hotel/Login"));
const HotelRegister = lazy(() => import("../pages/auth/hotel/Register"));

// Trang của khách hàng (UC-KH-TAIKHOAN-01)
const CustomerLogin = lazy(() => import("../pages/khachhang/Login"));
const CustomerRegister = lazy(() => import("../pages/khachhang/Register"));

const AuthRoutes = () => {
  return (
    <>
      {/* --- ADMIN --- */}
      <Route path="/admin/login" element={lazyPage(AdminLogin)} />
      <Route path="/admin/register" element={lazyPage(AdminRegister)} />

      {/* --- KHÁCH SẠN --- */}
      <Route path="/hotel/login" element={lazyPage(HotelLogin)} />
      <Route path="/hotel/register" element={lazyPage(HotelRegister)} />

      {/* --- KHÁCH HÀNG --- */}
      <Route path="/login" element={lazyPage(CustomerLogin)} />
      <Route path="/register" element={lazyPage(CustomerRegister)} />

      {/* Đường dẫn cũ dạng /customer/... (thẻ "Khách hàng" ở trang chủ, bookmark):
          chuyển về route chuẩn để không rơi vào 404. */}
      <Route path="/customer/login" element={<Navigate to="/login" replace />} />
      <Route path="/customer/register" element={<Navigate to="/register" replace />} />
      <Route path="/customer" element={<Navigate to="/phong" replace />} />
    </>
  );
};

export default AuthRoutes;
