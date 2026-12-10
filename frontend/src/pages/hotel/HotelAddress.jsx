import { useState, useEffect, useContext } from "react";
import { AuthContext } from "../../contexts/AuthContext";
import profileService from "../../services/khachsan/profileService";
import { useTinhOptions } from "../../hooks/useTinhOptions";
import { useXaOptions } from "../../hooks/useXaOptions";
import { toApiError } from "../../config/http";
import ToastNotification from "../../components/common/Crud/ToastNotification";

const HotelAddress = () => {
  const { user } = useContext(AuthContext);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form địa chỉ
  const [formData, setFormData] = useState({
    DC_Ma: "",
    DC_MoTa: "",
    DC_GPS: "",
    XA_Ma: "",
    TH_Ma: "", // Dùng để lọc Xã
  });
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  // Danh mục tra cứu: tỉnh (1 lần) + xã theo tỉnh đang chọn
  const tinhOptions = useTinhOptions();
  const xaOptions = useXaOptions(formData.TH_Ma);

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 3000);
  };

  // Tải địa chỉ hiện tại của khách sạn (kèm mã tỉnh của xã)
  useEffect(() => {
    const fetchAddress = async () => {
      const id = user?.KS_Ma || user?.ks_ma;
      if (!id) {
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const response = await profileService.getAddress(id);
        const address = response?.data;
        if (address) {
          setFormData({
            DC_Ma: address.dc_ma || "",
            DC_MoTa: address.dc_mota || "",
            DC_GPS: address.dc_gps || "",
            XA_Ma: address.xa_ma || "",
            TH_Ma: address.th_ma || "",
          });
        }
      } catch (error) {
        const apiError = toApiError(error);
        // 404 = khách sạn chưa khai báo địa chỉ, không phải lỗi
        if (apiError.status !== 404) showToast(apiError.message, "error");
      } finally {
        setLoading(false);
      }
    };
    fetchAddress();
  }, [user]);

  const handleInputChange = (event) => {
    const { name, value } = event.target;

    // Nếu đổi Tỉnh, reset lại Xã đã chọn
    if (name === "TH_Ma") {
      setFormData((prev) => ({ ...prev, TH_Ma: value, XA_Ma: "" }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setFormError("");

    if (!user) {
      return showToast(
        "Lỗi: Không tìm thấy thông tin đăng nhập. Vui lòng đăng nhập lại!",
        "error",
      );
    }

    if (!formData.XA_Ma) return setFormError("Vui lòng chọn Xã/Phường.");
    if (!formData.DC_MoTa)
      return setFormError("Vui lòng nhập địa chỉ chi tiết.");

    setSaving(true);
    try {
      const id = user.KS_Ma || user.ks_ma;
      await profileService.updateAddress(id, {
        DC_MoTa: formData.DC_MoTa,
        DC_GPS: formData.DC_GPS,
        XA_Ma: formData.XA_Ma,
      });

      showToast("Cập nhật địa chỉ thành công!");
    } catch (error) {
      setFormError(toApiError(error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-6 text-center">Đang tải thông tin địa chỉ...</div>;
  }

  return (
    <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4 shadow-sm sm:p-6">
      <h3 className="mb-4 flex items-center gap-2 border-b border-outline-variant/60 pb-3 font-semibold text-on-surface">
        <span className="material-symbols-outlined text-primary">
          location_on
        </span>
        Cập nhật Địa chỉ Khách sạn
      </h3>

      {formError && (
        <div className="mb-4 rounded-lg bg-error-container p-3 text-sm text-on-error-container">
          {formError}
        </div>
      )}

      {(tinhOptions.error || xaOptions.error) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-error-container p-3 text-sm text-on-error-container">
          <span>{tinhOptions.error || xaOptions.error}</span>
          <button
            type="button"
            className="min-h-11 rounded-lg border border-on-error-container/40 px-3 font-semibold sm:min-h-9"
            onClick={() => {
              tinhOptions.reload();
              xaOptions.reload();
            }}
          >
            Thử lại
          </button>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4">
        {/* Chọn Tỉnh / Thành phố */}
        <div>
          <label className="mb-1.5 block text-label-md" htmlFor="dia-chi-tinh">
            Tỉnh / Thành phố <span className="text-error">*</span>
          </label>
          <select
            id="dia-chi-tinh"
            name="TH_Ma"
            value={formData.TH_Ma}
            onChange={handleInputChange}
            className="min-h-11 w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 focus:ring-2 focus:ring-primary"
            required
          >
            <option value="">-- Chọn Tỉnh / Thành phố --</option>
            {tinhOptions.items.map((tinh) => (
              <option key={tinh.th_ma} value={tinh.th_ma}>
                {tinh.th_ten}
              </option>
            ))}
          </select>
        </div>

        {/* Chọn Xã / Phường */}
        <div>
          <label className="mb-1.5 block text-label-md" htmlFor="dia-chi-xa">
            Xã / Phường <span className="text-error">*</span>
          </label>
          <select
            id="dia-chi-xa"
            name="XA_Ma"
            value={formData.XA_Ma}
            onChange={handleInputChange}
            className="min-h-11 w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 focus:ring-2 focus:ring-primary disabled:opacity-50"
            disabled={!formData.TH_Ma || xaOptions.loading}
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
          {!formData.TH_Ma && (
            <p className="mt-1 text-xs text-outline">Vui lòng chọn Tỉnh trước.</p>
          )}
        </div>

        {/* Địa chỉ chi tiết */}
        <div>
          <label className="mb-1.5 block text-label-md" htmlFor="dia-chi-mo-ta">
            Địa chỉ chi tiết (Số nhà, đường...){" "}
            <span className="text-error">*</span>
          </label>
          <input
            id="dia-chi-mo-ta"
            name="DC_MoTa"
            value={formData.DC_MoTa}
            onChange={handleInputChange}
            className="min-h-11 w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 focus:ring-2 focus:ring-primary"
            placeholder="VD: 123 Đường Lê Lợi"
            required
          />
        </div>

        {/* Tọa độ GPS */}
        <div>
          <label className="mb-1.5 block text-label-md" htmlFor="dia-chi-gps">
            Tọa độ GPS (Tùy chọn)
          </label>
          <input
            id="dia-chi-gps"
            name="DC_GPS"
            value={formData.DC_GPS}
            onChange={handleInputChange}
            className="min-h-11 w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 focus:ring-2 focus:ring-primary"
            placeholder="VD: 10.762622, 106.660172"
          />
        </div>

        <div className="flex justify-end pt-4">
          <button
            type="submit"
            disabled={saving}
            className="flex min-h-11 items-center gap-2 rounded-lg bg-primary px-6 py-2.5 font-semibold text-on-primary shadow-sm transition-colors hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <span className="material-symbols-outlined animate-spin text-[18px]">
                progress_activity
              </span>
            ) : (
              <span className="material-symbols-outlined text-[18px]">save</span>
            )}
            {saving ? "Đang lưu..." : "Lưu Địa Chỉ"}
          </button>
        </div>
      </form>

      <ToastNotification toast={toast} />
    </div>
  );
};

export default HotelAddress;
