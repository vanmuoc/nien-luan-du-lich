// src/pages/khachhang/Login.jsx
import { useContext, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { AuthContext } from "../../contexts/AuthContext";
import PasswordInput from "../../components/common/PasswordInput";
import { toApiError } from "../../config/http";

const inputCls =
  "w-full rounded-lg border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm text-on-surface transition focus:border-primary focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/30";

const Login = () => {
  const { user, loginKhachHang } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const notice = location.state?.message || "";
  // Đăng nhập xong quay lại đúng trang khách đang xem (popup đặt phòng gửi `state.from`).
  const from = location.state?.from || "/phong";

  // Đã đăng nhập bằng tài khoản khách ⇒ vào thẳng danh sách phòng
  if (user?.role?.toLowerCase() === "customer") {
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await loginKhachHang(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      const apiError = toApiError(err);
      setError(apiError.errors?.[0]?.message || apiError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-2">
      {/* Cột giới thiệu: chỉ hiện từ lg để không chiếm chỗ trên mobile */}
      <aside className="hidden flex-col justify-between bg-primary p-10 text-on-primary lg:flex xl:p-14">
        <Link to="/phong" className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
            <span className="material-symbols-outlined text-2xl">travel_explore</span>
          </span>
          <span className="text-xl font-bold">Travel Hub</span>
        </Link>

        <div className="max-w-reading">
          <h1 className="text-3xl font-bold leading-tight">
            Đăng nhập để xem phòng và giá theo khung giờ
          </h1>
          <ul className="mt-6 space-y-3 text-sm text-primary-fixed/90">
            <li className="flex items-start gap-2">
              <span className="material-symbols-outlined text-[20px]">check_circle</span>
              Giá niêm yết theo từng ngày và từng khung giờ
            </li>
            <li className="flex items-start gap-2">
              <span className="material-symbols-outlined text-[20px]">check_circle</span>
              Xem ảnh, tiện nghi và lịch giá 30 ngày
            </li>
            <li className="flex items-start gap-2">
              <span className="material-symbols-outlined text-[20px]">check_circle</span>
              Theo dõi thông tin tài khoản của bạn
            </li>
          </ul>
        </div>
      </aside>

      <main className="flex items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <Link to="/phong" className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-on-primary">
                <span className="material-symbols-outlined text-[20px]">travel_explore</span>
              </span>
              <span className="text-lg font-bold text-on-surface">Travel Hub</span>
            </Link>
            <Link
              to="/phong"
              className="text-sm font-medium text-primary hover:underline"
            >
              Xem phòng
            </Link>
          </div>

          <div className="rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-6 shadow-sm sm:p-8">
            <h2 className="text-2xl font-bold text-on-surface">Đăng nhập</h2>
            <p className="mt-1 text-sm text-on-surface-variant">
              Dành cho khách hàng. Quản trị viên và khách sạn dùng trang đăng nhập riêng.
            </p>

            {notice && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                <span className="material-symbols-outlined text-[18px]">check_circle</span>
                {notice}
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-lg border border-error/30 bg-error-container px-3 py-2 text-sm text-on-error-container"
              >
                <span className="material-symbols-outlined text-[18px]">error</span>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="kh-email"
                  className="mb-1 block text-sm font-medium text-on-surface"
                >
                  Email <span className="text-error">*</span>
                </label>
                <input
                  id="kh-email"
                  type="email"
                  name="KH_Email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="ban@example.com"
                  className={inputCls}
                />
              </div>

              <div>
                <label
                  htmlFor="kh-password"
                  className="mb-1 block text-sm font-medium text-on-surface"
                >
                  Mật khẩu <span className="text-error">*</span>
                </label>
                <PasswordInput
                  id="kh-password"
                  name="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className={inputCls}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-on-primary transition hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <span className="material-symbols-outlined animate-spin text-[20px]">
                      progress_activity
                    </span>
                    Đang đăng nhập...
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[20px]">login</span>
                    Đăng nhập
                  </>
                )}
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-on-surface-variant">
              Chưa có tài khoản?{" "}
              <Link
                to="/register"
                className="font-semibold text-primary underline decoration-primary/30 underline-offset-4 hover:text-primary-container"
              >
                Đăng ký ngay
              </Link>
            </p>
          </div>

          <p className="mt-4 text-center text-sm">
            <Link to="/phong" className="text-on-surface-variant hover:text-primary">
              ← Xem phòng không cần đăng nhập
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
};

export default Login;
