// src/layouts/CustomerLayout.jsx
import { useContext, useEffect, useRef } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { AuthContext } from "../contexts/AuthContext";

/**
 * Khung trang dành cho khách: header + nội dung + footer (UC-KH-PHONG-01).
 * Chỉ đọc `user` từ AuthContext; không gọi API, không chứa nghiệp vụ.
 *
 * Header được đo chiều cao thật rồi ghi vào biến CSS `--app-header-h` để các khối `sticky`
 * của trang con (header phụ ở trang chi tiết phòng) ghim **đúng ngay dưới** thanh menu —
 * menu cao thấp khác nhau theo bề rộng và theo việc đã đăng nhập hay chưa, nên không
 * hard-code được.
 */
const CustomerLayout = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const headerRef = useRef(null);

  useEffect(() => {
    const el = headerRef.current;
    if (!el) return undefined;

    const ghiChieuCao = () => {
      const cao = Math.round(el.getBoundingClientRect().height);
      if (cao > 0) {
        document.documentElement.style.setProperty("--app-header-h", `${cao}px`);
      }
    };

    ghiChieuCao();
    const quanSat = new ResizeObserver(ghiChieuCao);
    quanSat.observe(el);
    return () => quanSat.disconnect();
  }, []);

  const laKhach = user?.role?.toLowerCase() === "customer";

  const handleLogout = () => {
    logout();
    navigate("/phong");
  };

  return (
    <div className="flex min-h-dvh flex-col bg-background text-on-surface">
      <header
        ref={headerRef}
        className="sticky top-0 z-40 border-b border-outline-variant/70 bg-surface-container-lowest/95 backdrop-blur"
      >
        <div className="flex w-full flex-wrap items-center gap-2 px-4 py-3 sm:gap-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex min-w-0 items-center gap-2" title="Về trang chọn vai trò đăng nhập">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-on-primary">
              <span className="material-symbols-outlined text-[20px]">travel_explore</span>
            </span>
            <span className="truncate text-lg font-bold">Travel Hub</span>
          </Link>

          <nav className="order-3 flex w-full items-center gap-1 sm:order-none sm:ml-4 sm:w-auto">
            <NavLink
              to="/phong"
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                }`
              }
            >
              Danh sách phòng
            </NavLink>
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {laKhach ? (
              <>
                {/* Bấm vào tên để mở trang tài khoản (UC-KH-TAIKHOAN-02) */}
                <Link
                  to="/tai-khoan"
                  title="Quản lý tài khoản"
                  className="hidden max-w-[14rem] truncate text-sm text-on-surface-variant transition hover:text-primary md:inline"
                >
                  Xin chào, {user?.KH_Ten || "bạn"}
                </Link>
                <Link
                  to="/tai-khoan"
                  title="Quản lý tài khoản"
                  aria-label="Quản lý tài khoản"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-outline-variant text-on-surface transition hover:bg-surface-container-low md:hidden"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    account_circle
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 rounded-lg border border-outline-variant px-3 py-2 text-sm font-medium text-on-surface transition hover:bg-surface-container-low"
                >
                  <span className="material-symbols-outlined text-[18px]">logout</span>
                  <span className="hidden sm:inline">Đăng xuất</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg border border-outline-variant px-3 py-2 text-sm font-medium text-on-surface transition hover:bg-surface-container-low"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-on-primary transition hover:bg-primary-container"
                >
                  Đăng ký
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="w-full flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>

      <footer className="border-t border-outline-variant/70 bg-surface-container-low">
        <div className="grid w-full gap-6 px-4 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div>
            <p className="text-lg font-bold text-on-surface">Travel Hub</p>
            <p className="mt-1 text-sm text-on-surface-variant">
              Hệ thống quản lý và đặt phòng khách sạn.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-on-surface">Khách hàng</p>
            <ul className="mt-2 space-y-1 text-sm text-on-surface-variant">
              <li>
                <Link to="/phong" className="hover:text-primary">
                  Xem danh sách phòng
                </Link>
              </li>
              <li>
                <Link to="/tai-khoan" className="hover:text-primary">
                  Tài khoản của tôi
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-primary">
                  Đăng nhập
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-primary">
                  Tạo tài khoản
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold text-on-surface">Hỗ trợ</p>
            <p className="mt-2 text-sm text-on-surface-variant">
              Số điện thoại khách sạn hiển thị trong trang chi tiết từng phòng.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-on-surface">Lưu ý</p>
            <p className="mt-2 text-sm text-on-surface-variant">
              Giá hiển thị theo khung giờ đã gồm phí sàn. Đơn đặt phòng và dịch vụ cần đăng
              nhập tài khoản khách để đặt và xem lại.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default CustomerLayout;
