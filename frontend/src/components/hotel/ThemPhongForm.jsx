// src/components/hotel/ThemPhongForm.jsx
import { useState, useEffect } from "react";
import danhMucPhongService from "../../services/khachsan/danhMucPhongService";
import loaiPhongService from "../../services/san/loaiPhongService";
import nganhDichVuService from "../../services/san/nganhDichVuService";

const EMPTY_FORM = {
  tu_phong: "",
  den_phong: "",
  phong_ten: "",
  phong_succhua: 2,
  dmp_ma: "",
  lp_ma: "",
  ndv_ma: "",
};

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#ff5e5e] focus:outline-none focus:ring-2 focus:ring-[#ff5e5e]/20 transition-all";

const Field = ({ label, required, hint, children }) => (
  <div>
    <label className="mb-1.5 block text-sm font-semibold text-slate-700">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    {children}
    {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
  </div>
);

const ThemPhongForm = ({ tangStt, ksMa, onSubmit, onCancel }) => {
  const [mode, setMode] = useState("bulk");
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [options, setOptions] = useState({ dmp: [], lp: [], ndv: [] });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Promise.all([
      danhMucPhongService.getAllByKs(ksMa),
      loaiPhongService.getAll(),
      nganhDichVuService.getLeafNodes(),
    ])
      .then(([dmpRes, lpRes, ndvRes]) => {
        setOptions({
          dmp: dmpRes.data || [],
          lp: lpRes.data || [],
          ndv: ndvRes.data || [],
        });
      })
      .catch((err) => console.error("Lỗi tải danh mục:", err));
  }, [ksMa]);

  const set = (key) => (e) =>
    setFormData((prev) => ({ ...prev, [key]: e.target.value }));

  const tu = Number(formData.tu_phong);
  const den = Number(formData.den_phong);
  const hasRange = formData.tu_phong !== "" && formData.den_phong !== "";
  const invalidRange = mode === "bulk" && hasRange && den < tu;
  const soPhongSeTao =
    mode === "bulk" && hasRange && !invalidRange ? den - tu + 1 : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!formData.ndv_ma) return setError("Vui lòng chọn Ngành dịch vụ.");
    if (mode === "single" && !formData.phong_ten.trim())
      return setError("Vui lòng nhập tên phòng.");
    if (mode === "bulk" && !hasRange)
      return setError("Vui lòng nhập khoảng số phòng.");
    if (invalidRange)
      return setError("Số phòng 'Đến' phải lớn hơn hoặc bằng số phòng 'Từ'.");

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
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 text-sm text-red-600">
          <span className="material-symbols-outlined text-[18px]">error</span>
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
        {[
          { key: "bulk", label: "Hàng loạt", icon: "stacks" },
          { key: "single", label: "1 phòng", icon: "bed" },
        ].map((m) => (
          <button
            key={m.key}
            type="button"
            onClick={() => setMode(m.key)}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-sm font-semibold transition-all ${
              mode === m.key
                ? "bg-white text-[#ff5e5e] shadow-sm"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">
              {m.icon}
            </span>
            {m.label}
          </button>
        ))}
      </div>

      <section className="space-y-4">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Thông tin phòng
        </h4>

        {mode === "bulk" ? (
          <>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Từ số phòng" required>
                <input
                  type="number"
                  min="1"
                  value={formData.tu_phong}
                  onChange={set("tu_phong")}
                  className={inputCls}
                  placeholder="VD: 101"
                />
              </Field>
              <Field label="Đến số phòng" required>
                <input
                  type="number"
                  min="1"
                  value={formData.den_phong}
                  onChange={set("den_phong")}
                  className={inputCls}
                  placeholder="VD: 105"
                />
              </Field>
            </div>

            {soPhongSeTao > 0 && (
              <div className="flex items-center gap-2 rounded-xl bg-[#fff5f5] px-3 py-2.5 text-sm text-[#ff5e5e] border border-[#ff5e5e]/20">
                <span className="material-symbols-outlined text-[18px]">
                  info
                </span>
                Sẽ tạo <strong>{soPhongSeTao}</strong> phòng, từ {tu} đến {den}
              </div>
            )}
            {invalidRange && (
              <div className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-600 border border-red-100">
                <span className="material-symbols-outlined text-[18px]">
                  warning
                </span>
                Số “Đến” đang nhỏ hơn số “Từ”
              </div>
            )}
          </>
        ) : (
          <Field label="Tên phòng" required>
            <input
              type="text"
              value={formData.phong_ten}
              onChange={set("phong_ten")}
              className={inputCls}
              placeholder="VD: Phòng VIP 1"
            />
          </Field>
        )}

        <Field label="Sức chứa (người)" hint="Số khách tối đa trong một phòng">
          <input
            type="number"
            min="1"
            value={formData.phong_succhua}
            onChange={set("phong_succhua")}
            className={inputCls}
          />
        </Field>
      </section>

      <section className="space-y-4">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Phân loại
        </h4>

        <Field label="Ngành dịch vụ" required>
          <select
            required
            value={formData.ndv_ma}
            onChange={set("ndv_ma")}
            className={inputCls}
          >
            <option value="">-- Chọn ngành --</option>
            {options.ndv.map((o) => (
              <option key={o.NDV_Ma} value={o.NDV_Ma}>
                {o.NDV_Ten}
              </option>
            ))}
          </select>
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Danh mục phòng">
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
          </Field>
          <Field label="Loại phòng">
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
          </Field>
        </div>
      </section>

      <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={loading || invalidRange}
          className="flex items-center gap-2 rounded-xl bg-[#ff5e5e] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#ff4242] disabled:opacity-60 transition-colors"
        >
          {loading && (
            <span className="material-symbols-outlined animate-spin text-[18px]">
              progress_activity
            </span>
          )}
          {loading
            ? "Đang lưu..."
            : mode === "bulk"
              ? "Tạo các phòng"
              : "Thêm phòng"}
        </button>
      </div>
    </form>
  );
};

export default ThemPhongForm;
