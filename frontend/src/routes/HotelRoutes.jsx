// src/routes/HotelRoutes.jsx
import { lazy } from "react";
import { Navigate, Route } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import { lazyPage } from "./lazyPage";
import HotelDashboard from "../pages/hotel/Dashboard";

// Trang khách sạn: tách chunk riêng, chỉ tải khi mở (FE-LZY-01/08)
const HotelProfile = lazy(() => import("../pages/hotel/HotelProfile"));
const DanhMucPhongCRUD = lazy(() => import("../pages/hotel/DanhMucPhongCRUD"));
const DichVuKSCRUD = lazy(() => import("../pages/hotel/DichVuKSCRUD"));
const MaGiamGiaKhachSanCRUD = lazy(() => import("../pages/hotel/MaGiamGiaKhachSanCRUD"));
const KhuTangCRUD = lazy(() => import("../pages/hotel/KhuTangCRUD"));
const PhongTangPage = lazy(() => import("../pages/hotel/PhongTangPage"));
const QuanLyTienNghiPhong = lazy(() => import("../pages/hotel/QuanLyTienNghiPhong"));
const KhungGioCRUD = lazy(() => import("../pages/hotel/KhungGioCRUD"));
const QuanLyTatCaPhong = lazy(() => import("../pages/hotel/QuanLyTatCaPhong"));
const ThongBaoKS = lazy(() => import("../pages/hotel/ThongBao"));
const KienNghiKS = lazy(() => import("../pages/hotel/KienNghi"));
const DatPhongKS = lazy(() => import("../pages/hotel/DatPhong"));
const ChiTietDatPhongKS = lazy(() => import("../pages/hotel/ChiTietDatPhong"));
const PhiSanKS = lazy(() => import("../pages/hotel/PhiSan"));
const ChiTietPhieuThuKS = lazy(() => import("../pages/hotel/ChiTietPhieuThuKS"));
const DanhGiaKhachSan = lazy(() => import("../pages/hotel/DanhGiaKhachSan"));
const ThongKeDoanhThu = lazy(() => import("../pages/hotel/ThongKeDoanhThu"));
const ThongKeDanhGia = lazy(() => import("../pages/hotel/ThongKeDanhGia"));
const TraCuuPhong = lazy(() => import("../pages/hotel/TraCuuPhong"));
const LeTan = lazy(() => import("../pages/hotel/LeTan"));
const ChuyenTienTre = lazy(() => import("../pages/hotel/ChuyenTienTre"));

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
            <div className="p-4 text-center text-sm text-outline sm:p-8">
              <span className="material-symbols-outlined text-5xl text-outline-variant">
                hotel
              </span>
              <h2 className="mt-4 text-lg font-semibold text-on-surface">
                Chào mừng đến với hệ thống quản trị!
              </h2>
              <p className="mt-2">Vui lòng chọn một mục từ menu bên trái để bắt đầu.</p>
            </div>
          }
        />

        {/* Các trang con (render vào <Outlet /> của DashboardLayout) */}
        <Route path="thong-tin-khach-san" element={lazyPage(HotelProfile)} />
        <Route path="danh-muc-phong" element={lazyPage(DanhMucPhongCRUD)} />
        {/* Đã gộp vào "Quản lý dịch vụ": giữ redirect cho link/bookmark cũ */}
        <Route path="danh-muc-dich-vu-ks" element={<Navigate to="/hotel/dich-vu" replace />} />
        <Route path="dich-vu" element={lazyPage(DichVuKSCRUD)} />
        <Route path="ma-giam-gia" element={lazyPage(MaGiamGiaKhachSanCRUD)} />
        <Route path="khu-tang" element={lazyPage(KhuTangCRUD)} />
        <Route path="khu-tang/tang/:tangStt" element={lazyPage(PhongTangPage)} />
        <Route path="quan-ly-tien-nghi-phong" element={lazyPage(QuanLyTienNghiPhong)} />
        <Route path="khung-gio" element={lazyPage(KhungGioCRUD)} />
        <Route path="quan-ly-tat-ca-phong" element={lazyPage(QuanLyTatCaPhong)} />
        <Route path="thong-bao" element={lazyPage(ThongBaoKS)} />
        <Route path="kien-nghi" element={lazyPage(KienNghiKS)} />
        {/* Tra cứu phòng trống (UC-KS-TRACUU-01) — chỉ đọc */}
        <Route path="tra-cuu-phong" element={lazyPage(TraCuuPhong)} />
        {/* Lễ tân – nhận phòng thực tế (UC-KS-CHECKIN-01) */}
        <Route path="le-tan" element={lazyPage(LeTan)} />
        {/* Đơn khách đặt trực tuyến (UC-KS-DONHANG-01) — chỉ đọc */}
        <Route path="dat-phong" element={lazyPage(DatPhongKS)} />
        <Route path="dat-phong/:hdksMa" element={lazyPage(ChiTietDatPhongKS)} />
        {/* Nhận xét của khách + phản hồi (UC-KS-DANHGIA-02) */}
        <Route path="danh-gia" element={lazyPage(DanhGiaKhachSan)} />
        {/* Thống kê doanh thu + đánh giá (UC-KS-THONGKE-01/02) - chỉ đọc */}
        <Route path="thong-ke-doanh-thu" element={lazyPage(ThongKeDoanhThu)} />
        <Route path="thong-ke-danh-gia" element={lazyPage(ThongKeDanhGia)} />
        {/* Phí sàn phải trả (UC-KS-PHISAN-01) */}
        <Route path="phi-san" element={lazyPage(PhiSanKS)} />
        <Route path="phi-san/:ttpsMa" element={lazyPage(ChiTietPhieuThuKS)} />
        {/* Chuyển tiền trễ: tiền về sau 2 phút giữ chỗ (UC-KS-CHUYENTIENTRE-01) */}
        <Route path="chuyen-tien-tre" element={lazyPage(ChuyenTienTre)} />
        {/* Tài khoản nhận tiền + webhook SePay đã gộp vào hồ sơ khách sạn —
            giữ redirect cho link/bookmark cũ (UC-KS-TAIKHOAN-02) */}
        <Route
          path="tai-khoan-nhan-tien"
          element={<Navigate to="/hotel/thong-tin-khach-san" replace />}
        />
      </Route>
    </Route>
  );
};

export default HotelRoutes;
