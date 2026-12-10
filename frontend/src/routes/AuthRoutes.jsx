// src/routes/AuthRoutes.jsx
import { lazy } from "react";
import { Route } from "react-router-dom";
import { lazyPage } from "./lazyPage";

// Trang đăng nhập/đăng ký: tách chunk riêng (FE-LZY-01)
const AdminLogin = lazy(() => import("../pages/auth/admin/Login"));
const AdminRegister = lazy(() => import("../pages/auth/admin/Register"));
const HotelLogin = lazy(() => import("../pages/auth/hotel/Login"));
const HotelRegister = lazy(() => import("../pages/auth/hotel/Register"));

const AuthRoutes = () => {
  return (
    <>
      {/* --- ADMIN --- */}
      <Route path="/admin/login" element={lazyPage(AdminLogin)} />
      <Route path="/admin/register" element={lazyPage(AdminRegister)} />

      {/* --- KHÁCH SẠN --- */}
      <Route path="/hotel/login" element={lazyPage(HotelLogin)} />
      <Route path="/hotel/register" element={lazyPage(HotelRegister)} />
    </>
  );
};

export default AuthRoutes;
