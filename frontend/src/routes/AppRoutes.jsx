// src/routes/AppRoutes.jsx
import { lazy } from "react";
import { Routes, Route } from "react-router-dom";
import AuthRoutes from "./AuthRoutes";
import AdminRoutes from "./AdminRoutes";
import HotelRoutes from "./HotelRoutes";
import ProtectedRoute from "./ProtectedRoute";
import CustomerLayout from "../layouts/CustomerLayout";
import { lazyPage } from "./lazyPage";

// Trang công khai: tách chunk riêng (FE-LZY-01)
const Home = lazy(() => import("../pages/Home"));
const NotFound = lazy(() => import("../pages/NotFound"));

// Trang khách hàng (UC-KH-PHONG-01, UC-KH-TAIKHOAN-02)
const DanhSachPhong = lazy(() => import("../pages/khachhang/DanhSachPhong"));
const ChiTietPhong = lazy(() => import("../pages/khachhang/ChiTietPhong"));
const TaiKhoan = lazy(() => import("../pages/khachhang/TaiKhoan"));

const AppRoutes = () => {
  return (
    <Routes>
      {/* 1. Trang chủ (cả / và /home) */}
      <Route path="/" element={lazyPage(Home)} />
      <Route path="/home" element={lazyPage(Home)} />

      {/* 2. Đăng nhập / Đăng ký */}
      {/* LƯU Ý: gọi hàm vì các file này trả về <Route>, không phải component */}
      {AuthRoutes()}

      {/* 3. Khu vực quản trị */}
      {AdminRoutes()}
      {HotelRoutes()}

      {/* 4. Khu vực khách hàng — công khai, không cần đăng nhập (UC-KH-PHONG-01) */}
      <Route element={<CustomerLayout />}>
        <Route path="/phong" element={lazyPage(DanhSachPhong)} />
        <Route path="/phong/:phongMa" element={lazyPage(ChiTietPhong)} />

        {/* Trang tài khoản: bắt buộc đăng nhập role customer (UC-KH-TAIKHOAN-02) */}
        <Route element={<ProtectedRoute allowedRoles={["customer"]} />}>
          <Route path="/tai-khoan" element={lazyPage(TaiKhoan)} />
        </Route>
      </Route>

      {/* 5. Bắt lỗi 404 (để cuối cùng) */}
      <Route path="*" element={lazyPage(NotFound)} />
    </Routes>
  );
};

export default AppRoutes;
