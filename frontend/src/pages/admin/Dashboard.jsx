// src/pages/admin/Dashboard.jsx
import { useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../contexts/AuthContext";
import DashboardLayout from "../../layouts/DashboardLayout";

// Cấu hình menu tách ra ngoài component để không tạo lại mỗi lần render
const ADMIN_MENU = [
  {
    title: "Quản lý trạng thái",
    children: [
      // { title: "Trạng thái đơn dịch vụ", path: "/admin/trang-thai-don" },
      // { title: "Trạng thái lịch trình", path: "/admin/trang-thai-lich-trinh" },
      { title: "Duyệt Phòng", path: "/admin/duyet-phong" }, // <-- THÊM DÒNG NÀY
    ],
  },
  {
    title: "Thông tin hệ thống",
    children: [
      { title: "Phí chiết khấu sàn", path: "/admin/phi-chiec-khau" },
      { title: "Sổ thu phí sàn", path: "/admin/phi-san" },
      {
        title: "Tài khoản nhận phí sàn",
        path: "/admin/tai-khoan-nhan-tien-san",
      },
      // { title: "Ngân hàng hỗ trợ", path: "/admin/ngan-hang" },
      // { title: "Thông tin địa lý", path: "/admin/quan-ly-thong-tin-dia-ly" },
      { title: "Quản lý mã giảm giá", path: "/admin/ma-giam-gia-san" },
      { title: "Thống kê doanh thu", path: "/admin/ma-giam-gia-san" },
    ],
  },
  {
    title: "Quản lý khách sạn",
    children: [
      {
        title: "Quản lý thông tin khách sạn",
        path: "/admin/thong-tin-khach-san",
      },
      { title: "Tiện nghi", path: "/admin/tien-nghi" },
      // { title: "Trạng thái phòng", path: "/admin/trang-thai-phong" },
      { title: "Loại phòng", path: "/admin/loai-phong" },
      // { title: "Trạng thái sảnh", path: "/admin/trang-thai-sanh" },
      { title: "Loại dịch vụ khách sạn", path: "/admin/loai-dv-ks" },
      { title: "Thống kê doanh thu", path: "/admin/loai-dv-ks" },
      { title: "Thống kê đánh giá", path: "/admin/loai-dv-ks" },
    ],
  },
  {
    title: "Thống báo và kiến nghị",
    children: [
      {
        title: "Thông báo",
        path: "/admin/thong-bao",
      },
      {
        title: "Kiến nghị khách sạn",
        path: "/admin/kien-nghi",
      },
    ],
  },
];

// Bảng màu: navy sâu cho sidebar, indigo làm màu nhấn, teal cho avatar, đỏ hồng dịu cho đăng xuất
const ADMIN_THEME = {
  sidebarBg: "#0f172a", // Giữ nền tối (Slate 900) để nổi bật màu cam
  sidebarText: "#cbd5e1", // Màu chữ xám nhạt
  menuHoverBg: "rgba(249, 115, 22, 0.15)", // Hover màu cam nhạt (Orange 500 với opacity 15%)
  menuActiveBg: "#f97316", // Màu cam chủ đạo (Tailwind Orange 500)
  menuActiveText: "#ffffff", // Chữ trắng khi active
  borderColor: "rgba(255, 255, 255, 0.1)",
  logoutBtnColor: "#f97316", // Nút đăng xuất màu cam
  accent: "#f97316", // Màu nhấn
};

const AdminDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/admin/login");
  };

  return (
    <DashboardLayout
      title="Sàn Du Lịch"
      menuConfig={ADMIN_MENU}
      userName={user?.STMDTL_Ten || "Quản trị viên"}
      userRole="Quản trị viên hệ thống"
      onLogout={handleLogout}
      theme={ADMIN_THEME}
    />
  );
};

export default AdminDashboard;
