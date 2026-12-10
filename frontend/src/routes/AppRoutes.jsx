// src/routes/AppRoutes.jsx
import { Routes, Route } from "react-router-dom";
import AuthRoutes from "./AuthRoutes";
import AdminRoutes from "./AdminRoutes";
import HotelRoutes from "./HotelRoutes";

import Home from "../pages/Home"; // Đảm bảo đường dẫn này đúng tới file Home.jsx của bạn
import NotFound from "../pages/NotFound";

const AppRoutes = () => {
  return (
    <Routes>
      {/* 1. Khai báo route cho trang chủ (Cả gốc / và /home đều vào trang chủ) */}
      <Route path="/" element={<Home />} />
      <Route path="/home" element={<Home />} />

      {/* 2. Nạp các route Đăng nhập / Đăng ký */}
      {/* LƯU Ý: Dùng {AuthRoutes()} thay vì <AuthRoutes /> */}
      {AuthRoutes()}

      {/* 3. Nạp các route bên trong trang Admin */}
      {/* LƯU Ý: Dùng {AdminRoutes()} thay vì <AdminRoutes /> */}
      {AdminRoutes()}
      {HotelRoutes()}
      {/* 4. Bắt lỗi 404 (để cuối cùng) */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default AppRoutes;
