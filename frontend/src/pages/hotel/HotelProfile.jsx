import { useState, useEffect, useContext, useCallback } from "react";
import { AuthContext } from "../../contexts/AuthContext";
import { profileService } from "../../services/khachsan/profileService";
import ToastNotification from "../../components/common/Crud/ToastNotification";
import PasswordInput from "../../components/common/PasswordInput";
import HotelAddress from "./HotelAddress";
import HotelHinhAnhSection from "../../components/hotel/HotelHinhAnhSection";
import TaiKhoanNhanTienSection from "../../components/common/TaiKhoanNhanTienSection";

/** Đổ hồ sơ API vào form (chỉ các trường được phép sửa). */
const toFormData = (data) => ({
  KS_Ten: data?.ks_ten || "",
  KS_Email: data?.ks_email || "",
  KS_SDT: data?.ks_sdt || "",
  password: "",
  confirmPassword: "",
});

const HotelProfile = ({ isReadOnly = false, ksId = null }) => {
  const { user } = useContext(AuthContext);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState(null);

  // State Form (Chỉ chứa các trường được phép sửa)
  const [formData, setFormData] = useState({
    KS_Ten: "",
    KS_Email: "",
    KS_SDT: "",
    password: "",
    confirmPassword: "",
  });
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  const showToast = useCallback((message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 3000);
  }, []);

  const fetchProfile = useCallback(
    async (id) => {
      try {
        const data = await profileService.getProfile(id);
        setProfile(data);
        setFormData(toFormData(data));
      } catch {
        showToast("Lỗi tải thông tin khách sạn", "error");
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  // Tải hồ sơ khi mở trang. Gọi service trực tiếp trong effect (setState chỉ chạy trong
  // callback `.then`) theo đúng cách `useNganHangOptions` làm — tránh
  // react-hooks/set-state-in-effect; cờ `ignore` bỏ qua response cũ (FE-PAG-11).
  useEffect(() => {
    // ✅ FIX: Nếu có ksId truyền vào (từ Admin) thì lấy ksId, không thì lấy user đang login
    const targetId = ksId || user?.KS_Ma || user?.ks_ma;
    if (!targetId) return undefined;

    let ignore = false;
    profileService
      .getProfile(targetId)
      .then((data) => {
        if (ignore) return;
        setProfile(data);
        setFormData(toFormData(data));
      })
      .catch(() => {
        if (ignore) return;
        showToast("Lỗi tải thông tin khách sạn", "error");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [user, ksId, showToast]);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError("");

    // Validate
    if (formData.password && formData.password !== formData.confirmPassword) {
      return setFormError("Mật khẩu xác nhận không khớp!");
    }

    setSaving(true);
    try {
      const dataToSend = {
        KS_Ten: formData.KS_Ten,
        KS_Email: formData.KS_Email,
        KS_SDT: formData.KS_SDT,
      };

      // Chỉ gửi password nếu người dùng có nhập
      if (formData.password) {
        dataToSend.password = formData.password;
      }

      await profileService.updateProfile(profile.ks_ma, dataToSend);

      showToast("Cập nhật thông tin thành công!");
      fetchProfile(profile.ks_ma); // Tải lại dữ liệu mới
    } catch (error) {
      setFormError(error.response?.data?.message || "Lỗi khi lưu thông tin");
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return <div className="p-6 text-center">Đang tải thông tin...</div>;

  return (
    <div className="w-full space-y-6 p-4 sm:p-6">
      <div>
        <h2 className="text-headline-lg font-bold text-on-surface">
          {isReadOnly ? "Hồ sơ Khách sạn" : "Thông tin Khách sạn"}
        </h2>
        <p className="text-body-sm text-outline mt-1 max-w-reading">
          {isReadOnly
            ? "Thông tin chi tiết của khách sạn."
            : "Quản lý hồ sơ và thông tin đăng nhập của khách sạn bạn."}
        </p>
      </div>

      {formError && (
        <div className="p-3 bg-error-container text-on-error-container rounded-lg text-sm border border-error/20 flex items-center gap-2">
          <span className="material-symbols-outlined">error</span>
          {formError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* CỘT TRÁI: THÔNG TIN HỆ THỐNG (READ-ONLY) */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm">
            <h3 className="font-semibold text-primary mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined">verified_user</span>
              Thông tin hệ thống
            </h3>

            <div className="space-y-3 text-sm">
              <div>
                <label className="text-outline block mb-1">Mã Khách Sạn</label>
                <div className="font-mono font-bold bg-surface-container-low px-3 py-2 rounded-lg border border-outline-variant/50">
                  {profile.ks_ma}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-outline block mb-1">
                    Tổng số tầng
                  </label>
                  <div className="font-semibold bg-surface-container-low px-3 py-2 rounded-lg border border-outline-variant/50">
                    {profile.ks_ts_tang || 0}
                  </div>
                </div>
                <div>
                  <label className="text-outline block mb-1">
                    Tổng số phòng
                  </label>
                  <div className="font-semibold bg-surface-container-low px-3 py-2 rounded-lg border border-outline-variant/50">
                    {profile.ks_ts_phong || 0}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-outline mb-1 flex items-center gap-1">
                    Đánh giá (Sao)
                    <span
                      className="material-symbols-outlined text-[14px]"
                      title="Hệ thống tự tính, không chỉnh sửa được"
                      aria-label="Hệ thống tự tính, không chỉnh sửa được"
                    >
                      lock
                    </span>
                  </label>
                  <div
                    className="font-semibold text-amber-500 bg-surface-container-low px-3 py-2 rounded-lg border border-outline-variant/50 flex items-center gap-1"
                    title="Điểm đánh giá do hệ thống tự tính từ dữ liệu thật của khách sạn"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      star
                    </span>
                    {profile.ks_danhgia || "0.00"}
                  </div>
                  <p className="mt-1 text-[11px] text-outline">
                    Hệ thống tự tính
                  </p>
                </div>
                <div>
                  <label className="text-outline block mb-1">
                    Lượt theo dõi
                  </label>
                  <div className="font-semibold bg-surface-container-low px-3 py-2 rounded-lg border border-outline-variant/50">
                    {profile.ks_theodoi || 0}
                  </div>
                </div>
              </div>

              {/* Khối hiển thị Link Bản đồ (Dành cho cả 2 chế độ) */}
              {profile.dc_gps && (
                <div className="pt-2">
                  <a
                    href={profile.dc_gps}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary bg-primary/10 hover:bg-primary/20 px-3 py-2 rounded-lg transition-colors w-full justify-center border border-primary/20"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      location_on
                    </span>
                    Xem vị trí trên Bản đồ
                  </a>
                </div>
              )}
            </div>

            <p className="text-xs text-outline mt-4 italic text-center">
              Các thông tin này do hệ thống quản lý, không thể sửa.
            </p>
          </div>
        </div>

        {/* CỘT PHẢI */}
        <div className="lg:col-span-2">
          {/* ✅ NẾU LÀ HOTEL (EDITABLE): HIỂN THỊ FORM */}
          {!isReadOnly ? (
            <form
              onSubmit={handleSave}
              className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm space-y-5"
            >
              <h3 className="font-semibold text-on-surface border-b border-outline-variant/60 pb-3 mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">
                  edit
                </span>
                Chỉnh sửa thông tin
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-label-md block mb-1.5">
                    Tên Khách sạn <span className="text-error">*</span>
                  </label>
                  <input
                    required
                    name="KS_Ten"
                    value={formData.KS_Ten}
                    onChange={handleInputChange}
                    className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="text-label-md block mb-1.5">
                    Số điện thoại
                  </label>
                  <input
                    name="KS_SDT"
                    value={formData.KS_SDT}
                    onChange={handleInputChange}
                    className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div>
                <label className="text-label-md block mb-1.5">
                  Email đăng nhập <span className="text-error">*</span>
                </label>
                <input
                  required
                  type="email"
                  name="KS_Email"
                  value={formData.KS_Email}
                  onChange={handleInputChange}
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="pt-4 border-t border-outline-variant/60 mt-4">
                <h4 className="font-medium text-sm text-primary mb-3">
                  Đổi mật khẩu (Bỏ trống nếu không muốn đổi)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-label-md block mb-1.5">
                      Mật khẩu mới
                    </label>
                    <PasswordInput
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      autoComplete="new-password"
                      placeholder="••••••••"
                      className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="text-label-md block mb-1.5">
                      Xác nhận mật khẩu mới
                    </label>
                    <PasswordInput
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleInputChange}
                      autoComplete="new-password"
                      placeholder="••••••••"
                      className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-primary text-on-primary rounded-lg font-semibold hover:bg-primary-container transition-colors shadow-sm flex items-center gap-2"
                >
                  {saving ? (
                    <span className="material-symbols-outlined animate-spin text-[18px]">
                      progress_activity
                    </span>
                  ) : (
                    <span className="material-symbols-outlined text-[18px]">
                      save
                    </span>
                  )}
                  {saving ? "Đang lưu..." : "Lưu Thay Đổi"}
                </button>
              </div>
            </form>
          ) : (
            /* ✅ NẾU LÀ ADMIN (READ-ONLY): HIỂN THỊ THÔNG TIN LIÊN HỆ */
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm space-y-4">
              <h3 className="font-semibold text-on-surface border-b border-outline-variant/60 pb-3 mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">
                  contact_phone
                </span>
                Thông tin liên hệ
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-outline block mb-1 text-sm">
                    Tên Khách sạn
                  </label>
                  <div className="font-semibold bg-surface-container-low px-3 py-2.5 rounded-lg border border-outline-variant/50">
                    {profile.ks_ten}
                  </div>
                </div>
                <div>
                  <label className="text-outline block mb-1 text-sm">
                    Số điện thoại
                  </label>
                  <div className="font-semibold bg-surface-container-low px-3 py-2.5 rounded-lg border border-outline-variant/50">
                    {profile.ks_sdt || "Chưa cập nhật"}
                  </div>
                </div>
              </div>

              <div>
                <label className="text-outline block mb-1 text-sm">
                  Email đăng nhập
                </label>
                <div className="font-semibold bg-surface-container-low px-3 py-2.5 rounded-lg border border-outline-variant/50">
                  {profile.ks_email}
                </div>
              </div>

              <div>
                <label className="text-outline block mb-1 text-sm">
                  Địa chỉ Khách sạn
                </label>
                <div className="text-on-surface bg-surface-container-low px-3 py-2.5 rounded-lg border border-outline-variant/50 leading-relaxed text-sm">
                  {[profile.dc_mota, profile.xa_ten, profile.th_ten]
                    .filter(Boolean)
                    .join(", ") || "Chưa cập nhật"}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* KHU VỰC CẬP NHẬT ĐỊA CHỈ (CHỈ HIỂN THỊ VỚI KHÁCH SẠN) */}
      {!isReadOnly && (
        <div className="mt-8">
          <HotelAddress />
        </div>
      )}

      {/* ẢNH GIỚI THIỆU KHÁCH SẠN (UC-KS-HINHANHKS-01) — chỉ chủ khách sạn */}
      {!isReadOnly && (
        <div className="mt-8">
          <HotelHinhAnhSection showToast={showToast} />
        </div>
      )}

      {/* TÀI KHOẢN NHẬN TIỀN + WEBHOOK SEPAY (UC-KS-TAIKHOAN-02) — chỉ chủ khách sạn */}
      {!isReadOnly && (
        <div className="mt-8">
          <TaiKhoanNhanTienSection />
        </div>
      )}

      <ToastNotification toast={toast} />
    </div>
  );
};

export default HotelProfile;
