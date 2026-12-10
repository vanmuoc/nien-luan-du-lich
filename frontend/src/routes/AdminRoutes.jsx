// src/routes/AdminRoutes.jsx
import { lazy, Suspense } from "react";
import { Route } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import PageSkeleton from "../components/common/PageSkeleton";
import AdminDashboard from "../pages/admin/Dashboard";
// Các trang còn lại sẽ được tách chunk ở lô sau (FE-LZY-01..08)
import MaGiamGiaSanCRUD from "../pages/admin/MaGiamGiaSanCRUD";
import PhiChiecKhauCRUD from "../pages/admin/PhiChiecKhauCRUD";
import DuyetPhongCRUD from "../pages/admin/DuyetPhongCRUD";
import AdminHotelManagement from "../pages/admin/AdminHotelManagement";

// Danh mục tra cứu: tách chunk riêng, chỉ tải khi mở (FE-LZY-01/08)
const TinhXaCRUD = lazy(() => import("../pages/admin/TinhXaCRUD"));
const TrangThaiDonCRUD = lazy(() => import("../pages/admin/TrangThaiDonCRUD"));
const TrangThaiLichTrinhCRUD = lazy(() => import("../pages/admin/TrangThaiLichTrinhCRUD"));
const NganHangCRUD = lazy(() => import("../pages/admin/nganhangCRUD"));
const TienNghiCRUD = lazy(() => import("../pages/admin/TienNghiCRUD"));
const LoaiPhongCRUD = lazy(() => import("../pages/admin/LoaiPhongCRUD"));
const TrangThaiPhongCRUD = lazy(() => import("../pages/admin/trangThaiPhongCRUD"));
const TrangThaiSanhCRUD = lazy(() => import("../pages/admin/trangThaiSanhCRUD"));
const LoaiDichVuKSCRUD = lazy(() => import("../pages/admin/LoaiDichVuKSCRUD"));

/** Bọc route lazy trong Suspense có skeleton giữ chỗ (FE-LZY-02). */
const lazyPage = (Page) => (
  <Suspense fallback={<PageSkeleton rows={8} />}>
    <Page />
  </Suspense>
);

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

        <Route path="trang-thai-don" element={lazyPage(TrangThaiDonCRUD)} />
        <Route path="trang-thai-lich-trinh" element={lazyPage(TrangThaiLichTrinhCRUD)} />
        <Route path="thong-bao" element={<ThongBao />} />
        <Route path="quan-ly-thong-tin-dia-ly" element={lazyPage(TinhXaCRUD)} />
        <Route path="ngan-hang" element={lazyPage(NganHangCRUD)} />
        <Route path="ma-giam-gia-san" element={<MaGiamGiaSanCRUD />} />
        <Route path="phi-chiec-khau" element={<PhiChiecKhauCRUD />} />
        <Route path="tien-nghi" element={lazyPage(TienNghiCRUD)} />
        <Route path="loai-phong" element={lazyPage(LoaiPhongCRUD)} />
        <Route path="trang-thai-phong" element={lazyPage(TrangThaiPhongCRUD)} />
        <Route path="trang-thai-sanh" element={lazyPage(TrangThaiSanhCRUD)} />
        <Route path="loai-dv-ks" element={lazyPage(LoaiDichVuKSCRUD)} />
        <Route path="duyet-phong" element={<DuyetPhongCRUD />} />
        <Route path="thong-tin-khach-san" element={<AdminHotelManagement />} />
      </Route>
    </Route>
  );
};

export default AdminRoutes;
