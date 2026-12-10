// src/routes/AppRoutes.jsx
import { lazy } from "react";
import { Routes, Route } from "react-router-dom";
import AuthRoutes from "./AuthRoutes";
import AdminRoutes from "./AdminRoutes";
import HotelRoutes from "./HotelRoutes";
import { lazyPage } from "./lazyPage";

// Trang công khai: tách chunk riêng (FE-LZY-01)
const Home = lazy(() => import("../pages/Home"));
const NotFound = lazy(() => import("../pages/NotFound"));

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

      {/* 4. Bắt lỗi 404 (để cuối cùng) */}
      <Route path="*" element={lazyPage(NotFound)} />
    </Routes>
  );
};

export default AppRoutes;
