import { useState, useEffect, useContext } from "react";
import { AuthContext } from "../../contexts/AuthContext";
import profileService from "../../services/khachsan/profileService";
import { tinhService } from "../../services/san/tinhService";
import { xaService } from "../../services/san/xaService";
import ToastNotification from "../../components/common/Crud/ToastNotification";

const HotelAddress = () => {
  const { user } = useContext(AuthContext);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // State dữ liệu gốc
  const [tinhList, setTinhList] = useState([]);
  const [xaList, setXaList] = useState([]);
  const [filteredXaList, setFilteredXaList] = useState([]);

  // State Form
  const [formData, setFormData] = useState({
    DC_Ma: "",
    DC_MoTa: "",
    DC_GPS: "",
    XA_Ma: "",
    TH_Ma: "", // Dùng để filter Xã
  });

  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 3000);
  };

  // 1. Tải dữ liệu Tỉnh, Xã và Địa chỉ hiện tại
  useEffect(() => {
    const fetchData = async () => {
      if (!user || !(user.KS_Ma || user.ks_ma)) return;
      const id = user.KS_Ma || user.ks_ma;

      try {
        setLoading(true);

        // 1. Lấy Tỉnh và Xã trước (để dropdown luôn có dữ liệu)
        const [tinhRes, xaRes] = await Promise.all([
          tinhService.getAll(),
          xaService.getAll(),
        ]);

        setTinhList(tinhRes.data || []);
        setXaList(xaRes.data || []);

        // 2. Lấy địa chỉ (bọc trong try/catch riêng)
        try {
          const addressRes = await profileService.getAddress(id);
          if (addressRes.data) {
            const addr = addressRes.data;
            const currentXa = xaRes.data.find((x) => x.xa_ma === addr.xa_ma);

            setFormData({
              DC_Ma: addr.dc_ma,
              DC_MoTa: addr.dc_mota || "",
              DC_GPS: addr.dc_gps || "",
              XA_Ma: addr.xa_ma || "",
              TH_Ma: currentXa ? currentXa.th_ma : "",
            });
          }
        } catch (addrError) {
          console.log("Khách sạn chưa có địa chỉ:", addrError);
        }
      } catch (error) {
        showToast("Lỗi tải dữ liệu Tỉnh/Xã", "error");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

  // 2. Khi thay đổi Tỉnh, cập nhật danh sách Xã
  useEffect(() => {
    if (formData.TH_Ma) {
      const filtered = xaList.filter((xa) => xa.th_ma === formData.TH_Ma);
      setFilteredXaList(filtered);
    } else {
      setFilteredXaList([]);
    }
  }, [formData.TH_Ma, xaList]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    // Nếu đổi Tỉnh, reset lại Xã đã chọn
    if (name === "TH_Ma") {
      setFormData((prev) => ({ ...prev, TH_Ma: value, XA_Ma: "" }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError("");

    // THÊM DÒNG NÀY: Kiểm tra user trước khi làm gì tiếp theo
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
      // Lấy ID an toàn (hỗ trợ cả chữ Hoa và chữ Thường từ Postgres)
      const id = user.KS_Ma || user.ks_ma;

      const dataToSend = {
        DC_MoTa: formData.DC_MoTa,
        DC_GPS: formData.DC_GPS,
        XA_Ma: formData.XA_Ma,
      };

      // Thêm log để kiểm tra xem có chạy tới đây không
      console.log("Đang gửi API lưu địa chỉ:", id, dataToSend);

      await profileService.updateAddress(id, dataToSend);

      showToast("Cập nhật địa chỉ thành công!");
    } catch (error) {
      console.error("Lỗi API địa chỉ:", error);
      setFormError(error.response?.data?.message || "Lỗi khi lưu địa chỉ");
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return <div className="p-6 text-center">Đang tải thông tin địa chỉ...</div>;

  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm">
      <h3 className="font-semibold text-on-surface border-b border-outline-variant/60 pb-3 mb-4 flex items-center gap-2">
        <span className="material-symbols-outlined text-primary">
          location_on
        </span>
        Cập nhật Địa chỉ Khách sạn
      </h3>

      {formError && (
        <div className="mb-4 p-3 bg-error-container text-on-error-container rounded-lg text-sm">
          {formError}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4">
        {/* Chọn Tỉnh / Thành phố */}
        <div>
          <label className="text-label-md block mb-1.5">
            Tỉnh / Thành phố <span className="text-error">*</span>
          </label>
          <select
            name="TH_Ma"
            value={formData.TH_Ma}
            onChange={handleInputChange}
            className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary"
            required
          >
            <option value="">-- Chọn Tỉnh / Thành phố --</option>
            {tinhList.map((tinh) => (
              <option key={tinh.th_ma} value={tinh.th_ma}>
                {tinh.th_ten}
              </option>
            ))}
          </select>
        </div>

        {/* Chọn Xã / Phường */}
        <div>
          <label className="text-label-md block mb-1.5">
            Xã / Phường <span className="text-error">*</span>
          </label>
          <select
            name="XA_Ma"
            value={formData.XA_Ma}
            onChange={handleInputChange}
            className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary disabled:opacity-50"
            disabled={!formData.TH_Ma}
            required
          >
            <option value="">-- Chọn Xã / Phường --</option>
            {filteredXaList.map((xa) => (
              <option key={xa.xa_ma} value={xa.xa_ma}>
                {xa.xa_ten}
              </option>
            ))}
          </select>
          {!formData.TH_Ma && (
            <p className="text-xs text-outline mt-1">
              Vui lòng chọn Tỉnh trước.
            </p>
          )}
        </div>

        {/* Địa chỉ chi tiết */}
        <div>
          <label className="text-label-md block mb-1.5">
            Địa chỉ chi tiết (Số nhà, đường...){" "}
            <span className="text-error">*</span>
          </label>
          <input
            name="DC_MoTa"
            value={formData.DC_MoTa}
            onChange={handleInputChange}
            className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary"
            placeholder="VD: 123 Đường Lê Lợi"
            required
          />
        </div>

        {/* Tọa độ GPS */}
        <div>
          <label className="text-label-md block mb-1.5">
            Tọa độ GPS (Tùy chọn)
          </label>
          <input
            name="DC_GPS"
            value={formData.DC_GPS}
            onChange={handleInputChange}
            className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary"
            placeholder="VD: 10.762622, 106.660172"
          />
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
            {saving ? "Đang lưu..." : "Lưu Địa Chỉ"}
          </button>
        </div>
      </form>

      <ToastNotification toast={toast} />
    </div>
  );
};

export default HotelAddress;
