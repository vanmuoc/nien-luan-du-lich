import { useState, useEffect } from "react";
import { danhMucPhongService } from "../../../services/khachsan/danhMucPhongService";
import { loaiPhongService } from "../../../services/san/loaiPhongService";
import { nganhDichVuService } from "../../../services/san/nganhDichVuService";
import { labelCls, ghostBtnCls } from "./phongShared";

const blueInputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 transition focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10";
const bluePrimaryBtnCls =
  "inline-flex items-center justify-center gap-2 rounded-full bg-blue-500 px-5 py-2 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-60";

const EMPTY_FORM = {
  tu_phong: "",
  den_phong: "",
  phong_ten: "",
  phong_so: "",
  phong_succhua: 2,
  phong_dientich: "",
  dmp_ma: "",
  lp_ma: "",
  ndv_ma: "",
  tien_to: "", // ✅ Thêm tiền tố
  hau_to: "", // ✅ Thêm hậu tố
};

const ThemPhongPanel = ({
  tang,
  khuTen,
  tangStt,
  ksMa,
  onSubmit,
  onCancel,
  onPreview,
  onModeChange,
  onQuantityChange,
}) => {
  const [mode, setMode] = useState("bulk");
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [options, setOptions] = useState({ dmp: [], lp: [], ndv: [] });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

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

  useEffect(() => {
    if (onModeChange) onModeChange(mode);
  }, [mode, onModeChange]);

  const set = (key) => (e) =>
    setFormData((prev) => ({ ...prev, [key]: e.target.value }));

  /**
   * Diện tích (m²): nhận cả dấu phẩy kiểu Việt Nam, giữ tối đa 1 chữ số thập phân
   * (cột `phong.phong_dientich` là `numeric(5,1)`, UC-KS-PHONG-03 §4).
   */
  const setDienTich = (e) => {
    const raw = e.target.value.replace(",", ".");
    if (!/^\d*\.?\d{0,1}$/.test(raw)) return;
    setFormData((prev) => ({ ...prev, phong_dientich: raw }));
  };

  /**
   * Đổi tab: số phòng chỉ thuộc phòng độc lập, nên xoá khi sang tab Đại diện
   * để số đã gõ ở tab "1 phòng" không bị gửi kèm (UC-KS-PHONG-03 §4).
   */
  const doiMode = (nextMode) => {
    setMode(nextMode);
    if (nextMode === "representative") {
      setFormData((prev) => ({ ...prev, phong_so: "" }));
    }
  };

  const tu = Number(formData.tu_phong);
  const den = Number(formData.den_phong);
  const hasRange = formData.tu_phong !== "" && formData.den_phong !== "";
  const invalidRange =
    (mode === "bulk" || mode === "representative") && hasRange && den < tu;

  const soPhongSeTao =
    (mode === "bulk" || mode === "representative") && hasRange && !invalidRange
      ? den - tu + 1
      : 0;

  // ✅ Hàm tạo tên hiển thị thử nghiệm
  const getDemoName = (index) => {
    const prefix = formData.tien_to.trim();
    const suffix = formData.hau_to.trim();
    if (!prefix && !suffix) return `Phòng ${index}`;
    return `${prefix}${index}${suffix}`;
  };

  useEffect(() => {
    if (!onQuantityChange) return;
    if (mode === "representative") {
      onQuantityChange(soPhongSeTao);
    } else {
      onQuantityChange(1);
    }
  }, [mode, soPhongSeTao, onQuantityChange]);

  useEffect(() => {
    if (!onPreview) return;
    if (mode === "single") onPreview(formData.phong_ten.trim());
    else if (mode === "representative") {
      onPreview(formData.phong_ten.trim() || "Đại diện mới");
    } else if (hasRange && !invalidRange) {
      // Preview dạng "AA2 - AA5" hoặc "Phòng 2 - Phòng 5"
      onPreview(`${getDemoName(tu)} - ${getDemoName(den)}`);
    } else {
      onPreview("");
    }
  }, [
    mode,
    formData.phong_ten,
    formData.tu_phong,
    formData.den_phong,
    formData.tien_to,
    formData.hau_to,
  ]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!formData.ndv_ma) return setError("Vui lòng chọn Ngành dịch vụ.");
    if (mode === "single" && !formData.phong_ten.trim())
      return setError("Vui lòng nhập tên phòng.");
    if (mode === "representative" && !formData.phong_ten.trim())
      return setError("Vui lòng nhập tên đại diện.");
    if ((mode === "bulk" || mode === "representative") && !hasRange)
      return setError("Vui lòng nhập khoảng số phòng.");
    if (invalidRange)
      return setError("Số phòng 'Đến' phải lớn hơn hoặc bằng 'Từ'.");

    setLoading(true);
    try {
      await onSubmit({ mode, ...formData, tang_stt: tangStt });
    } catch (err) {
      setError(err.response?.data?.message || "Lỗi khi thêm phòng");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 pb-10">
      <div>
        <p className="text-[15px] text-blue-600 font-medium">
          Phòng sẽ được thêm vào Tầng {tang?.tang_ten ?? ""}
          {khuTen ? ` - ${khuTen}` : ""}
        </p>
        <h2 className="text-xl font-bold text-slate-900 mt-1">
          Thông tin Tạo phòng
        </h2>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-[4px] border border-red-100 bg-red-50 px-3 py-2.5 text-sm text-red-600">
          <span className="material-symbols-outlined text-[18px]">error</span>
          {error}
        </div>
      )}

      <div className="space-y-4">
        {/* 3 TABS */}
        <div className="grid grid-cols-3 gap-1 rounded-full bg-slate-100 p-1">
          {[
            { key: "bulk", label: "Hàng loạt", icon: "stacks" },
            { key: "single", label: "1 phòng", icon: "bed" },
            { key: "representative", label: "Đại diện", icon: "domain" },
          ].map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => doiMode(m.key)}
              className={`flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-medium transition ${mode === m.key ? "bg-blue-500 text-white shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
            >
              <span className="material-symbols-outlined text-[16px]">
                {m.icon}
              </span>
              {m.label}
            </button>
          ))}
        </div>

        {/* FORM NHẬP LIỆU */}
        {mode === "single" ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Tên phòng *</label>
              <input
                type="text"
                placeholder="VD: Phòng VIP 1"
                value={formData.phong_ten}
                onChange={set("phong_ten")}
                className={blueInputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Số phòng</label>
              <input
                type="text"
                maxLength={50}
                placeholder="VD: AA.110"
                value={formData.phong_so}
                onChange={set("phong_so")}
                className={blueInputCls}
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Bỏ trống thì lấy bằng tên phòng.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {mode === "representative" && (
              <div>
                <label className={labelCls}>Tên phòng đại diện *</label>
                <input
                  type="text"
                  placeholder="VD: Standard"
                  value={formData.phong_ten}
                  onChange={set("phong_ten")}
                  className={blueInputCls}
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Phòng đại diện là phòng bán (loại phòng), không có số phòng
                  vật lý. Số phòng bên dưới là của các phòng con.
                </p>
              </div>
            )}

            {/* ✅ THÊM Ô TIỀN TỐ / HẬU TỐ */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Tiền tố (Không bắt buộc)</label>
                <input
                  type="text"
                  placeholder="VD: A, VIP, P."
                  value={formData.tien_to}
                  onChange={set("tien_to")}
                  className={blueInputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Hậu tố (Không bắt buộc)</label>
                <input
                  type="text"
                  placeholder="VD: A, VIP, P."
                  value={formData.hau_to}
                  onChange={set("hau_to")}
                  className={blueInputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min="1"
                placeholder="Từ số phòng *"
                value={formData.tu_phong}
                onChange={set("tu_phong")}
                className={blueInputCls}
              />
              <input
                type="number"
                min="1"
                placeholder="Đến số phòng *"
                value={formData.den_phong}
                onChange={set("den_phong")}
                className={blueInputCls}
              />
            </div>

            {soPhongSeTao > 0 && (
              <p className="mt-1 flex items-start gap-1.5 text-sm font-medium text-blue-600">
                <span className="material-symbols-outlined text-[18px] mt-0.5">
                  info
                </span>
                <span>
                  {mode === "representative"
                    ? `Sẽ tạo 1 phòng Đại diện và ${soPhongSeTao} phòng Vật lý (${getDemoName(tu)} -> ${getDemoName(den)})`
                    : `Sẽ tạo ${soPhongSeTao} phòng, từ ${getDemoName(tu)} đến ${getDemoName(den)}`}
                </span>
              </p>
            )}
          </div>
        )}

        {/* SỨC CHỨA & DIỆN TÍCH */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Sức chứa</label>
            <input
              type="number"
              min="1"
              value={formData.phong_succhua}
              onChange={set("phong_succhua")}
              className={blueInputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Diện tích (m²)</label>
            <input
              type="text"
              inputMode="decimal"
              value={String(formData.phong_dientich ?? "").replace(".", ",")}
              onChange={setDienTich}
              placeholder="VD: 42.5"
              className={blueInputCls}
            />
          </div>
        </div>

        {/* NGÀNH DỊCH VỤ */}
        <div>
          <label className={labelCls}>
            Ngành dịch vụ <span className="text-red-500">*</span>
          </label>
          <select
            required
            value={formData.ndv_ma}
            onChange={set("ndv_ma")}
            className={blueInputCls}
          >
            <option value="">-- Chọn ngành --</option>
            {options.ndv.map((o) => (
              <option key={o.ndv_ma} value={o.ndv_ma}>
                {o.ndv_ten}
              </option>
            ))}
          </select>
        </div>

        {/* DANH MỤC & LOẠI PHÒNG */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Danh mục phòng</label>
            <select
              value={formData.dmp_ma}
              onChange={set("dmp_ma")}
              className={blueInputCls}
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
              className={blueInputCls}
            >
              <option value="">-- Không chọn --</option>
              {options.lp.map((o) => (
                <option key={o.lp_ma} value={o.lp_ma}>
                  {o.lp_ten}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 pt-4 border-t border-slate-200">
        <button
          type="submit"
          disabled={loading || invalidRange}
          className={bluePrimaryBtnCls}
        >
          {loading
            ? "Đang lưu..."
            : mode === "bulk"
              ? "Tạo các phòng"
              : mode === "representative"
                ? "Tạo phòng & Đại diện"
                : "Thêm phòng"}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className={ghostBtnCls}>
            Hủy
          </button>
        )}
      </div>
    </form>
  );
};
export default ThemPhongPanel;
