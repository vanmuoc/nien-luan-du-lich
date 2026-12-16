// src/pages/khachhang/Register.jsx
import { useContext, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { AuthContext } from "../../contexts/AuthContext";
import PasswordInput from "../../components/common/PasswordInput";
import { toApiError } from "../../config/http";

const inputCls =
  "w-full rounded-lg border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm text-on-surface transition focus:border-primary focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/30";

const MAT_KHAU_TOI_THIEU = 8;

const Register = () => {
  const { user, registerKhachHang } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  // Tạo tài khoản xong quay lại đúng trang khách đang xem (popup đặt phòng gửi `state.from`).
  const from = location.state?.from || "/phong";

  const [form, setForm] = useState({
    KH_Ten: "",
    KH_Email: "",
    KH_SDT: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user?.role?.toLowerCase() === "customer") {
    return <Navigate to={from} replace />;
  }

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (form.password.length < MAT_KHAU_TOI_THIEU) {
      setError(`Mật khẩu tối thiểu ${MAT_KHAU_TOI_THIEU} ký tự`);
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Mật khẩu xác nhận không khớp!");
      return;
    }

    setSubmitting(true);
    try {
      await registerKhachHang({
        KH_Ten: form.KH_Ten,
        KH_Email: form.KH_Email,
        KH_SDT: form.KH_SDT.trim() || null,
        password: form.password,
      });
      navigate("/login", {
        replace: true,
        state: { from, message: "Đăng ký tài khoản thành công! Vui lòng đăng nhập." },
      });
    } catch (err) {
      const apiError = toApiError(err);
      setError(apiError.errors?.[0]?.message || apiError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 py-10 sm:px-6">
      <div className="w-full max-w-xl">
        <div className="mb-5 flex items-center justify-between">
          <Link to="/phong" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-on-primary">
              <span className="material-symbols-outlined text-[20px]">travel_explore</span>
            </span>
            <span className="text-lg font-bold text-on-surface">Travel Hub</span>
          </Link>
          <Link to="/login" className="text-sm font-medium text-primary hover:underline">
            Đã có tài khoản?
          </Link>
        </div>

        <div className="rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-6 shadow-sm sm:p-8">
          <h1 className="text-2xl font-bold text-on-surface">Tạo tài khoản khách hàng</h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            Chỉ cần họ tên, email và mật khẩu. Bạn có thể bổ sung địa chỉ sau.
          </p>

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
                htmlFor="kh-ten"
                className="mb-1 block text-sm font-medium text-on-surface"
              >
                Họ tên <span className="text-error">*</span>
              </label>
              <input
                id="kh-ten"
                name="KH_Ten"
                type="text"
                required
                maxLength={50}
                autoComplete="name"
                value={form.KH_Ten}
                onChange={handleChange}
                placeholder="Nguyễn Văn A"
                className={inputCls}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="kh-email"
                  className="mb-1 block text-sm font-medium text-on-surface"
                >
                  Email <span className="text-error">*</span>
                </label>
                <input
                  id="kh-email"
                  name="KH_Email"
                  type="email"
                  required
                  maxLength={100}
                  autoComplete="email"
                  value={form.KH_Email}
                  onChange={handleChange}
                  placeholder="ban@example.com"
                  className={inputCls}
                />
              </div>
              <div>
                <label
                  htmlFor="kh-sdt"
                  className="mb-1 block text-sm font-medium text-on-surface"
                >
                  Số điện thoại
                </label>
                <input
                  id="kh-sdt"
                  name="KH_SDT"
                  type="tel"
                  maxLength={14}
                  autoComplete="tel"
                  value={form.KH_SDT}
                  onChange={handleChange}
                  placeholder="0912345678"
                  className={inputCls}
                />
                <p className="mt-1 text-xs text-on-surface-variant">
                  Không dùng để đăng nhập — chỉ để khách sạn liên hệ.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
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
                  autoComplete="new-password"
                  value={form.password}
                  onChange={handleChange}
                  className={inputCls}
                />
              </div>
              <div>
                <label
                  htmlFor="kh-confirm"
                  className="mb-1 block text-sm font-medium text-on-surface"
                >
                  Nhập lại mật khẩu <span className="text-error">*</span>
                </label>
                <PasswordInput
                  id="kh-confirm"
                  name="confirmPassword"
                  required
                  autoComplete="new-password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  className={inputCls}
                />
              </div>
            </div>

            <p className="text-xs text-on-surface-variant">
              Mật khẩu tối thiểu {MAT_KHAU_TOI_THIEU} ký tự.
            </p>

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
                  Đang tạo tài khoản...
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[20px]">how_to_reg</span>
                  Tạo tài khoản
                </>
              )}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-on-surface-variant">
            Đã có tài khoản?{" "}
            <Link
              to="/login"
              className="font-semibold text-primary underline decoration-primary/30 underline-offset-4 hover:text-primary-container"
            >
              Đăng nhập
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
