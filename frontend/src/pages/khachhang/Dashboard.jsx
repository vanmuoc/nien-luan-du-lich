// src/pages/khachhang/Dashboard.jsx
import { useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../contexts/AuthContext";
import DashboardLayout from "../../layouts/DashboardLayout";

/**
 * Khung khu vực **tài khoản của khách** (UC-KH-TAIKHOAN-03): menu trái + header + nội dung con,
 * cùng bộ khung với actor khách sạn/sàn (chốt 16/12/2026) để khách thấy dashboard quen thuộc.
 *
 * Cấu hình menu tách ra ngoài component để không tạo lại mỗi lần render.
 */
const CUSTOMER_MENU = [
  { title: "Xem phòng", path: "/phong" },
  { title: "Đơn đặt phòng", path: "/tai-khoan/don-hang" },
  { title: "Hồ sơ của tôi", path: "/tai-khoan/ho-so" },
];

/** Tông xanh ngọc cho khách, phân biệt với cam của khách sạn và xanh dương của sàn. */
const CUSTOMER_THEME = {
  sidebarBg: "#0f172a",
  sidebarText: "#cbd5e1",
  menuHoverBg: "rgba(20, 184, 166, 0.15)",
  menuActiveBg: "#0d9488",
  menuActiveText: "#ffffff",
  borderColor: "rgba(255, 255, 255, 0.1)",
  logoutBtnColor: "#0d9488",
  accent: "#0d9488",
};

const CustomerDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/phong");
  };

  return (
    <DashboardLayout
      title="Tài khoản của tôi"
      menuConfig={CUSTOMER_MENU}
      userName={user?.KH_Ten || "Khách hàng"}
      userRole="Khách hàng"
      onLogout={handleLogout}
      theme={CUSTOMER_THEME}
    />
  );
};

export default CustomerDashboard;
