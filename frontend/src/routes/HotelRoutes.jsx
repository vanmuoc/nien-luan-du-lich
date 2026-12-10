// src/routes/HotelRoutes.jsx
import { Route } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import HotelDashboard from "../pages/hotel/Dashboard";
import HotelProfile from "../pages/hotel/HotelProfile";
import DanhMucPhongCRUD from "../pages/hotel/DanhMucPhongCRUD";
import DanhMucDichVuKSCRUD from "../pages/hotel/DanhMucDichVuKSCRUD";
import MaGiamGiaKhachSanCRUD from "../pages/hotel/MaGiamGiaKhachSanCRUD";
import KhuTangCRUD from "../pages/hotel/KhuTangCRUD";
import PhongTangPage from "../pages/hotel/PhongTangPage";
import QuanLyTienNghiPhong from "../pages/hotel/QuanLyTienNghiPhong";
import KhungGioCRUD from "../pages/hotel/KhungGioCRUD";
import QuanLyTatCaPhong from "../pages/hotel/QuanLyTatCaPhong";

// Bên trong return của Routes:
// ... trong khối <Route path="/hotel" element={<HotelDashboard />}>
const HotelRoutes = () => {
  return (
    // Bọc bảo vệ: Chỉ user có role 'hotel' mới được vào
    <Route element={<ProtectedRoute allowedRoles={["hotel"]} />}>
      {/* Layout cha: Chứa Sidebar, Header và khu vực hiển thị nội dung con */}
      <Route path="/hotel" element={<HotelDashboard />}>
        {/* Trang mặc định khi vào đúng /hotel */}
        <Route
          index
          element={
            <div className="p-8 text-center text-gray-500 mt-10">
              <span className="material-symbols-outlined text-5xl mb-4 text-gray-300">
                hotel
              </span>
              <h2 className="text-xl font-semibold">
                Chào mừng đến với hệ thống quản trị!
              </h2>
              <p className="text-sm mt-2">
                Vui lòng chọn một mục từ menu bên trái để bắt đầu.
              </p>
            </div>
          }
        />

        {/* Các trang con (sẽ được render vào vị trí thẻ <Outlet /> trong DashboardLayout) */}
        <Route path="thong-tin-khach-san" element={<HotelProfile />} />
        <Route path="danh-muc-phong" element={<DanhMucPhongCRUD />} />
        <Route path="danh-muc-dich-vu-ks" element={<DanhMucDichVuKSCRUD />} />
        <Route path="ma-giam-gia" element={<MaGiamGiaKhachSanCRUD />} />
        <Route path="khu-tang" element={<KhuTangCRUD />} />
        <Route path="khu-tang/tang/:tangStt" element={<PhongTangPage />} />
        <Route
          path="quan-ly-tien-nghi-phong"
          element={<QuanLyTienNghiPhong />}
        />
        <Route path="khung-gio" element={<KhungGioCRUD />} />
        <Route path="quan-ly-tat-ca-phong" element={<QuanLyTatCaPhong />} />

        {/* Sau này bạn có thể thêm các route khác ở đây (ví dụ: quản lý mã giảm giá, quản lý phòng...) */}
      </Route>
    </Route>
  );
};

export default HotelRoutes;
