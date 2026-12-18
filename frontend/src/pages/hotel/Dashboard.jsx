// src/pages/hotel/Dashboard.jsx
import { useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../contexts/AuthContext";
import DashboardLayout from "../../layouts/DashboardLayout";

// Cấu hình menu tách ra ngoài component để không tạo lại mỗi lần render
const HOTEL_MENU = [
  {
    title: "Quản lý hạ tầng",
    children: [
      { title: "Thông tin khách sạn", path: "/hotel/thong-tin-khach-san" },
      { title: "Khu & Tầng", path: "/hotel/khu-tang" },
      {
        title: "Quản lý Tất cả phòng", // <-- Thêm mục này
        path: "/hotel/quan-ly-tat-ca-phong",
      },
      { title: "Danh mục phòng", path: "/hotel/danh-muc-phong" },
      { title: "Mã giảm giá", path: "/hotel/ma-giam-gia" },
      { title: "Khung giờ thuê", path: "/hotel/khung-gio" },
      {
        title: "Quản lý dịch vụ",
        path: "/hotel/dich-vu",
      },
    ],
  },

  {
    title: "Quản lý kinh doanh",
    children: [
      { title: "Tra cứu phòng trống", path: "/hotel/tra-cuu-phong" },
      { title: "Lễ tân", path: "/hotel/le-tan" },

      { title: "Đơn đặt phòng", path: "/hotel/dat-phong" },
      { title: "Chuyển tiền trễ", path: "/hotel/chuyen-tien-tre" },
      { title: "Nhận xét của khách", path: "/hotel/danh-gia" },
      { title: "Phí sàn phải trả", path: "/hotel/phi-san" },
    ],
  },
  {
    title: "Thông báo và kiến nghị",
    children: [
      { title: "Thông báo", path: "/hotel/thong-bao" },
      { title: "Kiến nghị", path: "/hotel/kien-nghi" },
    ],
  },
  {
    title: "Thống kê và báo cáo",
    children: [
      { title: "Thống kê doanh thu", path: "/hotel/thong-ke-doanh-thu" },
      {
        title: "Thống kê đánh giá",
        path: "/hotel/thong-ke-danh-gia",
      },
    ],
  },
];

// BẢNG MÀU MỚI: Chuyển sang tông Vàng Cam (Orange)
const HOTEL_THEME = {
  sidebarBg: "#0f172a", // Giữ nền tối (Slate 900) để nổi bật màu cam
  sidebarText: "#cbd5e1", // Màu chữ xám nhạt
  menuHoverBg: "rgba(249, 115, 22, 0.15)", // Hover màu cam nhạt (Orange 500 với opacity 15%)
  menuActiveBg: "#f97316", // Màu cam chủ đạo (Tailwind Orange 500)
  menuActiveText: "#ffffff", // Chữ trắng khi active
  borderColor: "rgba(255, 255, 255, 0.1)",
  logoutBtnColor: "#f97316", // Nút đăng xuất màu cam
  accent: "#f97316", // Màu nhấn
};

const HotelDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/hotel/login");
  };

  return (
    <DashboardLayout
      title="Hệ thống quản trị Localhome"
      menuConfig={HOTEL_MENU}
      userName={user?.KhachSan_Ten || "Quản trị viên khách sạn"}
      userRole="Quản trị viên khách sạn"
      onLogout={handleLogout}
      theme={HOTEL_THEME}
    />
  );
};

export default HotelDashboard;
