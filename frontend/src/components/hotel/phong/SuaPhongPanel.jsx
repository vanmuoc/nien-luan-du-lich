import { useState, useEffect } from "react";
import { danhMucPhongService } from "../../../services/khachsan/danhMucPhongService";
import { loaiPhongService } from "../../../services/san/loaiPhongService";
import { nganhDichVuService } from "../../../services/san/nganhDichVuService";
import { phongService } from "../../../services/khachsan/phongService";
import {
  inputCls,
  labelCls,
  noteCls,
  primaryBtnCls,
  ghostBtnCls,
} from "./phongShared";

const SuaPhongPanel = ({ phong, ksMa, onSuccess, onCancel }) => {
  const [formData, setFormData] = useState({
    phong_ten: "",
    phong_so: "",
    phong_succhua: 2,
    phong_dientich: "",
    dmp_ma: "",
    lp_ma: "",
    ndv_ma: "",
  });
  const [options, setOptions] = useState({ dmp: [], lp: [], ndv: [] });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Đổ dữ liệu cũ vào form khi mở
  useEffect(() => {
    if (phong) {
      setFormData({
        phong_ten: phong.phong_ten || "",
        phong_so: phong.phong_so || "",
        phong_succhua: phong.phong_succhua || 2,
        // `numeric(5,1)` về từ `pg` dạng chuỗi ("42.0") ⇒ đổi sang số để ô nhập hiển thị gọn.
        phong_dientich:
          phong.phong_dientich === null || phong.phong_dientich === undefined
            ? ""
            : String(Number(phong.phong_dientich)),
        dmp_ma: phong.dmp_ma || "",
        lp_ma: phong.lp_ma || "",
        ndv_ma: phong.ndv_ma || "",
      });
    }
  }, [phong]);

  // Tải danh mục
  useEffect(() => {
    Promise.all([
      danhMucPhongService.getAllByKs(),
      loaiPhongService.lookup(),
      nganhDichVuService.getLeafNodes(),
    ])
      .then(([dmpRes, lpRes, ndvRes]) => {
        setOptions({
          dmp: dmpRes || [],
          lp: lpRes || [],
          ndv: ndvRes || [],
        });
      })
      .catch((err) => console.error("Lỗi tải danh mục:", err));
  }, [ksMa]);

  const set = (key) => (e) =>
    setFormData((prev) => ({ ...prev, [key]: e.target.value }));

  /**
   * Diện tích (m²): nhận dấu phẩy kiểu Việt Nam, giữ tối đa 1 chữ số thập phân;
   * state luôn lưu dấu chấm để gửi API (`numeric(5,1)`).
   */
  const setDienTich = (e) => {
    const raw = e.target.value.replace(",", ".");
    if (!/^\d*\.?\d{0,1}$/.test(raw)) return;
    setFormData((prev) => ({ ...prev, phong_dientich: raw }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!formData.phong_ten.trim()) return setError("Vui lòng nhập tên phòng.");
    if (!formData.ndv_ma) return setError("Vui lòng chọn Ngành dịch vụ.");

    setLoading(true);
    try {
      await phongService.update(phong.phong_ma, formData);
      onSuccess(); // Gọi hàm reload dữ liệu ở component cha
    } catch (err) {
      setError(err.response?.data?.message || "Lỗi khi cập nhật phòng");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-900">Chỉnh sửa phòng</h2>
        <button
          type="button"
          onClick={onCancel}
          className="text-slate-400 hover:text-slate-600"
        >
          <span className="material-symbols-outlined">close</span>
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-[4px] border border-red-100 bg-red-50 px-3 py-2.5 text-sm text-red-600">
          <span className="material-symbols-outlined text-[18px]">error</span>
          {error}
        </div>
      )}

      <div className={phong?.is_dai_dien ? "" : "grid gap-3 sm:grid-cols-2"}>
        <div>
          <label className={labelCls}>
            Tên phòng <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={formData.phong_ten}
            onChange={set("phong_ten")}
            className={inputCls}
            placeholder="VD: Phòng VIP 1"
          />
        </div>
        {/* Phòng đại diện là phòng bán, không có số phòng vật lý (UC-KS-PHONG-03 §4). */}
        {!phong?.is_dai_dien && (
          <div>
            <label className={labelCls}>Số phòng</label>
            <input
              type="text"
              maxLength={50}
              value={formData.phong_so}
              onChange={set("phong_so")}
              className={inputCls}
              placeholder="VD: AA.110"
            />
            <p className={noteCls}>
              Số/mã phòng vật lý. Bỏ trống thì lấy bằng tên phòng.
            </p>
          </div>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={labelCls}>Sức chứa (người)</label>
          <input
            type="number"
            min="1"
            value={formData.phong_succhua}
            onChange={set("phong_succhua")}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Diện tích (m²)</label>
          <input
            type="text"
            inputMode="decimal"
            value={String(formData.phong_dientich ?? "").replace(".", ",")}
            onChange={setDienTich}
            className={inputCls}
            placeholder="VD: 42.5"
          />
          <p className={noteCls}>
            Bỏ trống nếu chưa có số đo. Ảnh hưởng cả phòng vật lý trong nhóm.
          </p>
        </div>
      </div>

      <div>
        <label className={labelCls}>
          Ngành dịch vụ <span className="text-red-500">*</span>
        </label>
        <select
          required
          value={formData.ndv_ma}
          onChange={set("ndv_ma")}
          className={inputCls}
        >
          <option value="">-- Chọn ngành --</option>
          {options.ndv.map((o) => (
            <option key={o.ndv_ma} value={o.ndv_ma}>
              {o.ndv_ten}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className={labelCls}>Danh mục phòng</label>
        <select
          value={formData.dmp_ma}
          onChange={set("dmp_ma")}
          className={inputCls}
        >
          <option value="">-- Không chọn --</option>
          {options.dmp.map((o) => (
            <option key={o.dmp_ma} value={o.dmp_ma}>
              {o.dmp_ten}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className={labelCls}>Loại phòng</label>
        <select
          value={formData.lp_ma}
          onChange={set("lp_ma")}
          className={inputCls}
        >
          <option value="">-- Không chọn --</option>
          {options.lp.map((o) => (
            <option key={o.lp_ma} value={o.lp_ma}>
              {o.lp_ten}
            </option>
          ))}
        </select>
      </div>

      <div className="pt-2 flex items-center gap-3">
        <button type="submit" disabled={loading} className={primaryBtnCls}>
          {loading && (
            <span className="material-symbols-outlined animate-spin text-[18px]">
              progress_activity
            </span>
          )}
          {loading ? "Đang lưu..." : "Lưu thay đổi"}
        </button>
        <button type="button" onClick={onCancel} className={ghostBtnCls}>
          Hủy
        </button>
      </div>
    </form>
  );
};

export default SuaPhongPanel;
