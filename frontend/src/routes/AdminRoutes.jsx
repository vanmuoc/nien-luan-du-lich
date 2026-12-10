// src/routes/AdminRoutes.jsx
import { lazy, Suspense } from "react";
import { Route } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import PageSkeleton from "../components/common/PageSkeleton";
import AdminDashboard from "../pages/admin/Dashboard";
import TrangThaiDonCRUD from "../pages/admin/TrangThaiDonCRUD";
import TrangThaiLichTrinhCRUD from "../pages/admin/TrangThaiLichTrinhCRUD";
import NganHangCRUD from "../pages/admin/nganhangCRUD";
import MaGiamGiaSanCRUD from "../pages/admin/MaGiamGiaSanCRUD";
import PhiChiecKhauCRUD from "../pages/admin/PhiChiecKhauCRUD";
import TienNghiCRUD from "../pages/admin/TienNghiCRUD";
import LoaiPhongCRUD from "../pages/admin/LoaiPhongCRUD";
import TrangThaiPhongCRUD from "../pages/admin/TrangThaiPhongCRUD";
import TrangThaiSanhCRUD from "../pages/admin/TrangThaiSanhCRUD";
import LoaiDichVuKSCRUD from "../pages/admin/LoaiDichVuKSCRUD";
import DuyetPhongCRUD from "../pages/admin/DuyetPhongCRUD";
// ... (Các import cũ)
import AdminHotelManagement from "../pages/admin/AdminHotelManagement"; // ✅ Import

// Route ít dùng: tách chunk riêng (FE-LZY-01/08)
const TinhXaCRUD = lazy(() => import("../pages/admin/TinhXaCRUD"));

// ... trong phần return:
// Thêm vào trong khối <Route path="/admin" ...>
// Tạm thời tạo các component giả cho các trang chưa code

const ThongBao = () => (
  <div className="p-4 bg-white rounded shadow">
    Trang Thông báo (Đang phát triển)
  </div>
);

const AdminRoutes = () => {
  return (
    <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
      {/* Layout cha */}
      <Route path="/admin" element={<AdminDashboard />}>
        {/* Trang mặc định khi vào /admin */}
        <Route
          index
          element={
            <div className="p-4 text-xl text-gray-500">
              Chào mừng đến với hệ thống quản trị. Vui lòng chọn menu.
            </div>
          }
        />
        {/* Các trang con (Đường dẫn sẽ được ghép với /admin) */}
        <Route path="trang-thai-don" element={<TrangThaiDonCRUD />} />
        <Route
          path="trang-thai-lich-trinh"
          element={<TrangThaiLichTrinhCRUD />}
        />
        <Route path="thong-bao" element={<ThongBao />} />
        <Route
          path="quan-ly-thong-tin-dia-ly"
          element={
            <Suspense fallback={<PageSkeleton rows={8} />}>
              <TinhXaCRUD />
            </Suspense>
          }
        />
        <Route path="ngan-hang" element={<NganHangCRUD />} />
        <Route path="ma-giam-gia-san" element={<MaGiamGiaSanCRUD />} />
        <Route path="phi-chiec-khau" element={<PhiChiecKhauCRUD />} />
        <Route path="tien-nghi" element={<TienNghiCRUD />} />
        <Route path="loai-phong" element={<LoaiPhongCRUD />} />
        <Route path="trang-thai-phong" element={<TrangThaiPhongCRUD />} />
        <Route path="trang-thai-sanh" element={<TrangThaiSanhCRUD />} />
        <Route path="loai-dv-ks" element={<LoaiDichVuKSCRUD />} />
        <Route path="duyet-phong" element={<DuyetPhongCRUD />} />
        <Route
          path="thong-tin-khach-san"
          element={<AdminHotelManagement />}
        />{" "}
        {/* ✅ Thêm route */}
        {/* Thêm các Route khác tương tự ở đây */}
      </Route>
    </Route>
  );
};

export default AdminRoutes;
