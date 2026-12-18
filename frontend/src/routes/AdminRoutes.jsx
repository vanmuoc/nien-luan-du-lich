// src/routes/AdminRoutes.jsx
import { lazy } from "react";
import { Route } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import { lazyPage } from "./lazyPage";
import AdminDashboard from "../pages/admin/Dashboard";

// Trang quản trị sàn: tách chunk riêng, chỉ tải khi mở (FE-LZY-01/08)
const MaGiamGiaSanCRUD = lazy(() => import("../pages/admin/MaGiamGiaSanCRUD"));
const PhiChiecKhauCRUD = lazy(() => import("../pages/admin/PhiChiecKhauCRUD"));
const DuyetPhongCRUD = lazy(() => import("../pages/admin/DuyetPhongCRUD"));
const AdminHotelManagement = lazy(() => import("../pages/admin/AdminHotelManagement"));
const ThongBaoAdmin = lazy(() => import("../pages/admin/ThongBaoAdmin"));
const KienNghiAdmin = lazy(() => import("../pages/admin/KienNghiAdmin"));
const PhiSanThu = lazy(() => import("../pages/admin/PhiSanThu"));
const ChiTietPhieuThu = lazy(() => import("../pages/admin/ChiTietPhieuThu"));
const TaiKhoanNhanTienSan = lazy(() => import("../pages/admin/TaiKhoanNhanTienSan"));

// Thống kê doanh thu + đánh giá của sàn (UC-ADM-THONGKE-01): dùng lại UI khách sạn
const ThongKeDoanhThuSan = lazy(() => import("../pages/admin/ThongKeDoanhThuSan"));
const ThongKeDanhGiaSan = lazy(() => import("../pages/admin/ThongKeDanhGiaSan"));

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
        <Route path="thong-bao" element={lazyPage(ThongBaoAdmin)} />
        <Route path="kien-nghi" element={lazyPage(KienNghiAdmin)} />
        <Route path="quan-ly-thong-tin-dia-ly" element={lazyPage(TinhXaCRUD)} />
        <Route path="ngan-hang" element={lazyPage(NganHangCRUD)} />
        <Route path="ma-giam-gia-san" element={lazyPage(MaGiamGiaSanCRUD)} />
        <Route path="phi-chiec-khau" element={lazyPage(PhiChiecKhauCRUD)} />
        {/* Sổ thu phí sàn + tài khoản nhận phí (UC-ADM-PHISAN-01) */}
        <Route path="phi-san" element={lazyPage(PhiSanThu)} />
        <Route path="phi-san/:ttpsMa" element={lazyPage(ChiTietPhieuThu)} />
        <Route path="tai-khoan-nhan-tien-san" element={lazyPage(TaiKhoanNhanTienSan)} />
        <Route path="tien-nghi" element={lazyPage(TienNghiCRUD)} />
        <Route path="loai-phong" element={lazyPage(LoaiPhongCRUD)} />
        <Route path="trang-thai-phong" element={lazyPage(TrangThaiPhongCRUD)} />
        <Route path="trang-thai-sanh" element={lazyPage(TrangThaiSanhCRUD)} />
        <Route path="loai-dv-ks" element={lazyPage(LoaiDichVuKSCRUD)} />
        <Route path="duyet-phong" element={lazyPage(DuyetPhongCRUD)} />
        <Route path="thong-tin-khach-san" element={lazyPage(AdminHotelManagement)} />

        {/* Thống kê doanh thu + đánh giá theo khách sạn (UC-ADM-THONGKE-01) */}
        <Route path="thong-ke-doanh-thu" element={lazyPage(ThongKeDoanhThuSan)} />
        <Route path="thong-ke-danh-gia" element={lazyPage(ThongKeDanhGiaSan)} />
      </Route>
    </Route>
  );
};

export default AdminRoutes;
