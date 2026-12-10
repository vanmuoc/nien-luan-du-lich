// src/layouts/AdminBookingLayout.jsx
import { useContext } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { AuthContext } from "../contexts/AuthContext";

const AdminBookingLayout = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const ksMa = user?.KS_Ma || user?.ks_ma || "KS001";

  const handleLogout = () => {
    logout();
    navigate("/hotel/login");
  };

  return (
    <div className="min-h-dvh bg-gray-50 flex flex-col font-sans">
      {/* HEADER MÀU TRẮNG (Giống Localhome) */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-localhome-pink text-3xl">
              home
            </span>
            <span className="text-xl font-bold text-localhome-pink tracking-tight">
              Localhome.vn
            </span>
          </div>

          <nav className="hidden md:flex items-center space-x-6 text-sm font-medium text-gray-600">
            <Link to="/hotel" className="hover:text-localhome-pink transition">
              Tổng quan
            </Link>
            <Link
              to="/hotel/khu-tang"
              className="hover:text-localhome-pink transition"
            >
              Khu & Tầng
            </Link>
            <Link
              to="/hotel/danh-muc-phong"
              className="hover:text-localhome-pink transition"
            >
              Danh mục phòng
            </Link>
            <Link
              to="/hotel/ma-giam-gia"
              className="hover:text-localhome-pink transition"
            >
              Khuyến mãi
            </Link>
          </nav>

          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-gray-800">
                {user?.KhachSan_Ten || "Khách sạn"}
              </p>
              <p
                className="text-xs text-localhome-pink font-medium cursor-pointer"
                onClick={handleLogout}
              >
                Đăng xuất
              </p>
            </div>
            <div className="w-10 h-10 rounded-full bg-localhome-pink text-white flex items-center justify-center font-bold">
              KS
            </div>
          </div>
        </div>
      </header>

      {/* NỘI DUNG CHÍNH (CHIA 2 CỘT) */}
      <main className="flex-1 max-w-content mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>

      {/* FOOTER MÀU HỒNG ĐẬM (Giống Localhome) */}
      <footer className="bg-localhome-pink text-white mt-auto py-12">
        <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
          <div>
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined">home</span>{" "}
              Localhome.vn
            </h3>
            <p className="text-white/80">
              Hệ thống quản lý khách sạn toàn diện. Giúp bạn quản lý phòng, dịch
              vụ và doanh thu dễ dàng hơn.
            </p>
          </div>
          <div>
            <h4 className="text-lg font-bold mb-4">Quản lý hạ tầng</h4>
            <ul className="space-y-2 text-white/80">
              <li>
                <Link to="/hotel/khu-tang" className="hover:text-white">
                  Quản lý Khu & Tầng
                </Link>
              </li>
              <li>
                <Link to="/hotel/danh-muc-phong" className="hover:text-white">
                  Danh mục phòng
                </Link>
              </li>
              <li>
                <Link
                  to="/hotel/quan-ly-tien-nghi-phong"
                  className="hover:text-white"
                >
                  Tiện nghi phòng
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="text-lg font-bold mb-4">Hỗ trợ kỹ thuật</h4>
            <p className="text-white/80 mb-2">Hotline Admin: 1900 1234</p>
            <p className="text-white/80">Email: admin@localhome.vn</p>
          </div>
        </div>
        <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8 mt-8 pt-8 border-t border-white/20 text-center text-white/60 text-xs">
          © Copyright Localhome 2025 - Hệ thống quản trị.
        </div>
      </footer>
    </div>
  );
};

export default AdminBookingLayout;
