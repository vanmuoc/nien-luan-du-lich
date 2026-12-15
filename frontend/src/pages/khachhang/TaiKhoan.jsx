// src/pages/khachhang/TaiKhoan.jsx
import { useContext, useState } from "react";
import { Link } from "react-router-dom";
import { AuthContext } from "../../contexts/AuthContext";
import PasswordInput from "../../components/common/PasswordInput";
import { useKhachHangProfile } from "../../hooks/useKhachHangProfile";
import { useTinhOptions } from "../../hooks/useTinhOptions";
import { useXaOptions } from "../../hooks/useXaOptions";
import { toApiError } from "../../config/http";

const inputCls =
  "min-h-11 w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-on-surface transition focus:border-primary focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:cursor-not-allowed disabled:bg-surface-container-high disabled:text-on-surface-variant";

const labelCls = "mb-1 block text-sm font-medium text-on-surface";
const cardCls =
  "rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-4 shadow-sm sm:p-6";
const btnCls =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary transition hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-60";

/** Thông báo trong từng thẻ (không dùng toast để không mất khi cuộn). */
const Alert = ({ msg }) => {
  if (!msg) return null;
  const laLoi = msg.type === "error";
  return (
    <div
      role={laLoi ? "alert" : "status"}
      className={`rounded-lg p-3 text-sm ${
        laLoi
          ? "bg-error-container text-on-error-container"
          : "bg-primary/10 text-primary"
      }`}
    >
      {msg.text}
    </div>
  );
};

const TaiKhoan = () => {
  const { capNhatUser } = useContext(AuthContext);
  const { profile, loading, error, reload, saveProfile, saveAddress, changePassword } =
    useKhachHangProfile();

  // --- Thông tin cá nhân
  const [form, setForm] = useState({
    KH_Ten: "",
    KH_SDT: "",
    KH_GioiTinh: "",
    KH_NgaySinh: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState(null);

  // --- Địa chỉ
  const [diaChi, setDiaChi] = useState({
    TH_Ma: "",
    XA_Ma: "",
    DC_MoTa: "",
    DC_GPS: "",
  });
  const [savingAddress, setSavingAddress] = useState(false);
  const [addressMsg, setAddressMsg] = useState(null);
  const tinhOptions = useTinhOptions();
  const xaOptions = useXaOptions(diaChi.TH_Ma);

  // --- Mật khẩu
  const [matKhau, setMatKhau] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState(null);

  // Đổ dữ liệu server vào form khi hồ sơ vừa tải xong hoặc vừa lưu xong.
  // Dùng state "đã đồng bộ" thay cho useEffect để tránh cascading render
  // (react-hooks/set-state-in-effect); không đổi hành vi so với bản trước.
  const [syncedProfile, setSyncedProfile] = useState(null);
  if (profile && profile !== syncedProfile) {
    setSyncedProfile(profile);
    setForm({
      KH_Ten: profile.KH_Ten || "",
      KH_SDT: profile.KH_SDT || "",
      KH_GioiTinh:
        profile.KH_GioiTinh === null || profile.KH_GioiTinh === undefined
          ? ""
          : String(profile.KH_GioiTinh),
      KH_NgaySinh: profile.KH_NgaySinh || "",
    });
    setDiaChi({
      TH_Ma: profile.diaChi?.TH_Ma || "",
      XA_Ma: profile.diaChi?.XA_Ma || "",
      DC_MoTa: profile.diaChi?.DC_MoTa || "",
      DC_GPS: profile.diaChi?.DC_GPS || "",
    });
  }

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    setProfileMsg(null);
    setSavingProfile(true);
    try {
      const data = await saveProfile({
        KH_Ten: form.KH_Ten,
        KH_SDT: form.KH_SDT,
        KH_GioiTinh:
          form.KH_GioiTinh === "" ? null : form.KH_GioiTinh === "true",
        KH_NgaySinh: form.KH_NgaySinh || null,
      });
      // Đổi tên thì thanh trên (CustomerLayout) đổi theo ngay
      capNhatUser?.({ KH_Ten: data.KH_Ten, KH_SDT: data.KH_SDT });
      setProfileMsg({ type: "success", text: "Đã lưu thông tin cá nhân." });
    } catch (err) {
      const apiError = toApiError(err);
      setProfileMsg({
        type: "error",
        text: apiError.errors?.[0]?.message || apiError.message,
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleDiaChiChange = (event) => {
    const { name, value } = event.target;
    setDiaChi((current) =>
      name === "TH_Ma"
        ? { ...current, TH_Ma: value, XA_Ma: "" }
        : { ...current, [name]: value }
    );
  };

  const handleSaveAddress = async (event) => {
    event.preventDefault();
    setAddressMsg(null);
    if (!diaChi.XA_Ma) {
      setAddressMsg({ type: "error", text: "Vui lòng chọn Xã / Phường." });
      return;
    }
    setSavingAddress(true);
    try {
      await saveAddress({
        XA_Ma: diaChi.XA_Ma,
        DC_MoTa: diaChi.DC_MoTa,
        DC_GPS: diaChi.DC_GPS,
      });
      setAddressMsg({ type: "success", text: "Đã lưu địa chỉ." });
    } catch (err) {
      const apiError = toApiError(err);
      setAddressMsg({
        type: "error",
        text: apiError.errors?.[0]?.message || apiError.message,
      });
    } finally {
      setSavingAddress(false);
    }
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();
    setPasswordMsg(null);
    if (matKhau.newPassword !== matKhau.confirmPassword) {
      setPasswordMsg({ type: "error", text: "Mật khẩu xác nhận không khớp!" });
      return;
    }
    setSavingPassword(true);
    try {
      await changePassword({
        currentPassword: matKhau.currentPassword,
        newPassword: matKhau.newPassword,
      });
      setMatKhau({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setPasswordMsg({ type: "success", text: "Đổi mật khẩu thành công." });
    } catch (err) {
      const apiError = toApiError(err);
      setPasswordMsg({
        type: "error",
        text: apiError.errors?.[0]?.message || apiError.message,
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const tieuDe = (
    <header className="space-y-2">
      <Link
        to="/phong"
        className="inline-flex items-center gap-1 text-sm text-on-surface-variant transition hover:text-primary"
      >
        <span className="material-symbols-outlined text-[18px]">arrow_back</span>
        Về danh sách phòng
      </Link>
      <h1 className="text-2xl font-bold text-on-surface sm:text-3xl">Tài khoản của tôi</h1>
      <p className="text-sm text-on-surface-variant">
        Email dùng để đăng nhập nên không sửa được; các thông tin còn lại bạn tự
        cập nhật được.
      </p>
    </header>
  );

  if (loading) {
    return (
      <div className="w-full space-y-4">
        {tieuDe}
        <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className={`${cardCls} animate-pulse space-y-3`}>
              <div className="h-5 w-2/5 rounded bg-surface-container-high" />
              <div className="h-11 w-full rounded-lg bg-surface-container-high" />
              <div className="h-11 w-full rounded-lg bg-surface-container-high" />
              <div className="h-11 w-1/3 rounded-lg bg-surface-container-high" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full space-y-4">
        {tieuDe}
        <div className="rounded-2xl border border-error/40 bg-error-container/40 p-6 text-center">
          <span className="material-symbols-outlined text-4xl text-error">error</span>
          <p className="mt-2 font-semibold text-on-error-container">
            Không tải được thông tin tài khoản
          </p>
          <p className="mt-1 text-sm text-on-error-container/90">{error}</p>
          <button type="button" onClick={reload} className={`mt-4 ${btnCls}`}>
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-4">
      {tieuDe}

      <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        {/* ===== Thông tin cá nhân ===== */}
        <section className={cardCls}>
          <h2 className="flex items-center gap-2 border-b border-outline-variant/60 pb-3 text-base font-semibold text-on-surface">
            <span className="material-symbols-outlined text-primary">badge</span>
            Thông tin cá nhân
          </h2>

          <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
            <Alert msg={profileMsg} />

            <div>
              <label htmlFor="kh-ten" className={labelCls}>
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
                onChange={(event) =>
                  setForm((current) => ({ ...current, KH_Ten: event.target.value }))
                }
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="kh-email" className={labelCls}>
                Email
              </label>
              <input
                id="kh-email"
                type="email"
                value={profile?.KH_Email || ""}
                readOnly
                disabled
                className={inputCls}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="kh-sdt" className={labelCls}>
                  Số điện thoại
                </label>
                <input
                  id="kh-sdt"
                  name="KH_SDT"
                  type="tel"
                  inputMode="tel"
                  maxLength={14}
                  autoComplete="tel"
                  value={form.KH_SDT}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, KH_SDT: event.target.value }))
                  }
                  placeholder="0912345678"
                  className={inputCls}
                />
                <p className="mt-1 text-xs text-on-surface-variant">
                  Không dùng để đăng nhập — chỉ để khách sạn liên hệ.
                </p>
              </div>

              <div>
                <label htmlFor="kh-gioitinh" className={labelCls}>
                  Giới tính
                </label>
                <select
                  id="kh-gioitinh"
                  name="KH_GioiTinh"
                  value={form.KH_GioiTinh}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      KH_GioiTinh: event.target.value,
                    }))
                  }
                  className={inputCls}
                >
                  <option value="">Chưa cung cấp</option>
                  <option value="true">Nam</option>
                  <option value="false">Nữ</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="kh-ngaysinh" className={labelCls}>
                Ngày sinh
              </label>
              <input
                id="kh-ngaysinh"
                name="KH_NgaySinh"
                type="date"
                value={form.KH_NgaySinh}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    KH_NgaySinh: event.target.value,
                  }))
                }
                className={inputCls}
              />
            </div>

            <div className="flex justify-end">
              <button type="submit" disabled={savingProfile} className={btnCls}>
                <span
                  className={`material-symbols-outlined text-[18px] ${
                    savingProfile ? "animate-spin" : ""
                  }`}
                >
                  {savingProfile ? "progress_activity" : "save"}
                </span>
                {savingProfile ? "Đang lưu..." : "Lưu thông tin"}
              </button>
            </div>
          </form>
        </section>

        {/* ===== Địa chỉ ===== */}
        <section className={cardCls}>
          <h2 className="flex items-center gap-2 border-b border-outline-variant/60 pb-3 text-base font-semibold text-on-surface">
            <span className="material-symbols-outlined text-primary">location_on</span>
            Địa chỉ
          </h2>

          <form onSubmit={handleSaveAddress} className="mt-4 space-y-4">
            <Alert msg={addressMsg} />
            <Alert
              msg={
                tinhOptions.error || xaOptions.error
                  ? { type: "error", text: tinhOptions.error || xaOptions.error }
                  : null
              }
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="dia-chi-tinh" className={labelCls}>
                  Tỉnh / Thành phố <span className="text-error">*</span>
                </label>
                <select
                  id="dia-chi-tinh"
                  name="TH_Ma"
                  value={diaChi.TH_Ma}
                  onChange={handleDiaChiChange}
                  disabled={tinhOptions.loading}
                  className={inputCls}
                  required
                >
                  <option value="">
                    {tinhOptions.loading ? "Đang tải..." : "-- Chọn Tỉnh / Thành phố --"}
                  </option>
                  {tinhOptions.items.map((tinh) => (
                    <option key={tinh.th_ma} value={tinh.th_ma}>
                      {tinh.th_ten}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="dia-chi-xa" className={labelCls}>
                  Xã / Phường <span className="text-error">*</span>
                </label>
                <select
                  id="dia-chi-xa"
                  name="XA_Ma"
                  value={diaChi.XA_Ma}
                  onChange={handleDiaChiChange}
                  disabled={!diaChi.TH_Ma || xaOptions.loading}
                  className={inputCls}
                  required
                >
                  <option value="">
                    {xaOptions.loading ? "Đang tải Xã / Phường..." : "-- Chọn Xã / Phường --"}
                  </option>
                  {xaOptions.items.map((xa) => (
                    <option key={xa.xa_ma} value={xa.xa_ma}>
                      {xa.xa_ten}
                    </option>
                  ))}
                </select>
                {!diaChi.TH_Ma && (
                  <p className="mt-1 text-xs text-on-surface-variant">
                    Vui lòng chọn Tỉnh trước.
                  </p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="dia-chi-mo-ta" className={labelCls}>
                Địa chỉ chi tiết
              </label>
              <input
                id="dia-chi-mo-ta"
                name="DC_MoTa"
                type="text"
                value={diaChi.DC_MoTa}
                onChange={handleDiaChiChange}
                placeholder="VD: 123 Đường Lê Lợi"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="dia-chi-gps" className={labelCls}>
                Tọa độ GPS (tuỳ chọn)
              </label>
              <input
                id="dia-chi-gps"
                name="DC_GPS"
                type="text"
                value={diaChi.DC_GPS}
                onChange={handleDiaChiChange}
                placeholder="VD: 10.762622, 106.660172"
                className={inputCls}
              />
            </div>

            {profile?.diaChi?.TH_Ten && (
              <p className="text-xs text-on-surface-variant">
                Đang lưu: {profile.diaChi.XA_Ten}, {profile.diaChi.TH_Ten}
              </p>
            )}

            <div className="flex justify-end">
              <button type="submit" disabled={savingAddress} className={btnCls}>
                <span
                  className={`material-symbols-outlined text-[18px] ${
                    savingAddress ? "animate-spin" : ""
                  }`}
                >
                  {savingAddress ? "progress_activity" : "save"}
                </span>
                {savingAddress ? "Đang lưu..." : "Lưu địa chỉ"}
              </button>
            </div>
          </form>
        </section>

        {/* ===== Đổi mật khẩu ===== */}
        <section className={cardCls}>
          <h2 className="flex items-center gap-2 border-b border-outline-variant/60 pb-3 text-base font-semibold text-on-surface">
            <span className="material-symbols-outlined text-primary">lock_reset</span>
            Đổi mật khẩu
          </h2>

          <form onSubmit={handleChangePassword} className="mt-4 space-y-4">
            <Alert msg={passwordMsg} />

            <div>
              <label htmlFor="mk-hien-tai" className={labelCls}>
                Mật khẩu hiện tại <span className="text-error">*</span>
              </label>
              <PasswordInput
                id="mk-hien-tai"
                name="currentPassword"
                required
                autoComplete="current-password"
                value={matKhau.currentPassword}
                onChange={(event) =>
                  setMatKhau((current) => ({
                    ...current,
                    currentPassword: event.target.value,
                  }))
                }
                className={inputCls}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="mk-moi" className={labelCls}>
                  Mật khẩu mới <span className="text-error">*</span>
                </label>
                <PasswordInput
                  id="mk-moi"
                  name="newPassword"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={matKhau.newPassword}
                  onChange={(event) =>
                    setMatKhau((current) => ({
                      ...current,
                      newPassword: event.target.value,
                    }))
                  }
                  className={inputCls}
                />
                <p className="mt-1 text-xs text-on-surface-variant">Tối thiểu 8 ký tự.</p>
              </div>

              <div>
                <label htmlFor="mk-xac-nhan" className={labelCls}>
                  Nhập lại mật khẩu mới <span className="text-error">*</span>
                </label>
                <PasswordInput
                  id="mk-xac-nhan"
                  name="confirmPassword"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={matKhau.confirmPassword}
                  onChange={(event) =>
                    setMatKhau((current) => ({
                      ...current,
                      confirmPassword: event.target.value,
                    }))
                  }
                  className={inputCls}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button type="submit" disabled={savingPassword} className={btnCls}>
                <span
                  className={`material-symbols-outlined text-[18px] ${
                    savingPassword ? "animate-spin" : ""
                  }`}
                >
                  {savingPassword ? "progress_activity" : "password"}
                </span>
                {savingPassword ? "Đang lưu..." : "Đổi mật khẩu"}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
};

export default TaiKhoan;
