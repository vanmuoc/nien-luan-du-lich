// src/routes/AppRoutes.jsx
import { lazy } from "react";
import { Navigate, Routes, Route } from "react-router-dom";
import AuthRoutes from "./AuthRoutes";
import AdminRoutes from "./AdminRoutes";
import HotelRoutes from "./HotelRoutes";
import ProtectedRoute from "./ProtectedRoute";
import CustomerLayout from "../layouts/CustomerLayout";
import CustomerDashboard from "../pages/khachhang/Dashboard";
import { lazyPage } from "./lazyPage";

// Trang công khai: tách chunk riêng (FE-LZY-01)
const Home = lazy(() => import("../pages/Home"));
const NotFound = lazy(() => import("../pages/NotFound"));

// Trang khách hàng (UC-KH-PHONG-01, UC-KH-TAIKHOAN-02, UC-KH-KHACHSAN-01)
const DanhSachPhong = lazy(() => import("../pages/khachhang/DanhSachPhong"));
const ChiTietPhong = lazy(() => import("../pages/khachhang/ChiTietPhong"));
const ChiTietKhachSan = lazy(() => import("../pages/khachhang/ChiTietKhachSan"));

// Khu tài khoản khách: dashboard + đơn đặt phòng (UC-KH-TAIKHOAN-03, UC-KH-DATPHONG-03)
const HoSo = lazy(() => import("../pages/khachhang/HoSo"));
const DonHang = lazy(() => import("../pages/khachhang/DonHang"));
const ChiTietDonHang = lazy(() => import("../pages/khachhang/ChiTietDonHang"));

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
        <Route path="/khachsan/:ksMa" element={lazyPage(ChiTietKhachSan)} />
      </Route>

      {/* 5. Khu tài khoản khách: bắt buộc đăng nhập role customer (UC-KH-TAIKHOAN-03)
          Dùng chung DashboardLayout với khách sạn/sàn để khách có menu trái + header. */}
      <Route element={<ProtectedRoute allowedRoles={["customer"]} />}>
        <Route path="/tai-khoan" element={<CustomerDashboard />}>
          {/* Vào /tai-khoan mở thẳng danh sách đơn; hồ sơ là mục riêng trên menu */}
          <Route index element={<Navigate to="don-hang" replace />} />
          <Route path="don-hang" element={lazyPage(DonHang)} />
          <Route path="don-hang/:hdksMa" element={lazyPage(ChiTietDonHang)} />
          <Route path="ho-so" element={lazyPage(HoSo)} />
        </Route>
      </Route>

      {/* 6. Bắt lỗi 404 (để cuối cùng) */}
      <Route path="*" element={lazyPage(NotFound)} />
    </Routes>
  );
};

export default AppRoutes;
