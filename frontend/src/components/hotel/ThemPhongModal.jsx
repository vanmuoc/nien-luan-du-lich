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
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 transition focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10";
const labelCls = "mb-1.5 block text-sm font-medium text-slate-700";

const ThemPhongModal = ({ isOpen, onClose, onSubmit, tangStt, ksMa }) => {
  const [mode, setMode] = useState("bulk"); // "single" | "bulk"
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [options, setOptions] = useState({ dmp: [], lp: [], ndv: [] });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setMode("bulk");
    setFormData(EMPTY_FORM);
    setError("");

    const fetchOptions = async () => {
      try {
        const [dmpRes, lpRes, ndvRes] = await Promise.all([
          danhMucPhongService.getAllByKs(ksMa),
          loaiPhongService.getAll(),
          nganhDichVuService.getLeafNodes(),
        ]);
        setOptions({
          dmp: dmpRes.data || [],
          lp: lpRes.data || [],
          ndv: ndvRes.data || [],
        });
      } catch (err) {
        console.error("Lỗi tải danh mục:", err);
      }
    };
    fetchOptions();
  }, [isOpen, ksMa]);

  if (!isOpen) return null;

  // Xem trước số phòng sẽ tạo khi thêm hàng loạt
  const tu = Number(formData.tu_phong);
  const den = Number(formData.den_phong);
  const soPhongSeTao =
    mode === "bulk" &&
    formData.tu_phong !== "" &&
    formData.den_phong !== "" &&
    den >= tu
      ? den - tu + 1
      : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!formData.ndv_ma) return setError("Vui lòng chọn Ngành dịch vụ.");
    if (mode === "single" && !formData.phong_ten)
      return setError("Vui lòng nhập tên phòng.");
    if (mode === "bulk" && (!formData.tu_phong || !formData.den_phong))
      return setError("Vui lòng nhập khoảng số phòng.");

    setLoading(true);
    try {
      await onSubmit({ mode, ...formData, tang_stt: tangStt });
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Lỗi khi thêm phòng");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <span className="material-symbols-outlined">add_home</span>
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Thêm Phòng Mới
              </h2>
              <p className="text-xs text-slate-500">
                Tạo nhiều phòng cùng lúc hoặc thêm từng phòng
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="max-h-[75vh] space-y-5 overflow-y-auto p-6"
        >
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 text-sm text-red-600">
              <span className="material-symbols-outlined text-[18px]">
                error
              </span>
              {error}
            </div>
          )}

          {/* Chọn chế độ */}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            {[
              { key: "bulk", label: "Thêm hàng loạt", icon: "stacks" },
              { key: "single", label: "Thêm 1 phòng", icon: "bed" },
            ].map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setMode(m.key)}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-medium transition ${
                  mode === m.key
                    ? "bg-white text-primary shadow-sm"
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

          {/* Nội dung theo chế độ */}
          {mode === "bulk" ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>
                    Từ số phòng <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.tu_phong}
                    onChange={(e) =>
                      setFormData({ ...formData, tu_phong: e.target.value })
                    }
                    className={inputCls}
                    placeholder="VD: 101"
                  />
                </div>
                <div>
                  <label className={labelCls}>
                    Đến số phòng <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.den_phong}
                    onChange={(e) =>
                      setFormData({ ...formData, den_phong: e.target.value })
                    }
                    className={inputCls}
                    placeholder="VD: 105"
                  />
                </div>
              </div>

              {soPhongSeTao > 0 && (
                <div className="flex items-center gap-2 rounded-xl bg-primary/5 px-3 py-2.5 text-sm text-primary">
                  <span className="material-symbols-outlined text-[18px]">
                    info
                  </span>
                  Sẽ tạo <strong>{soPhongSeTao}</strong> phòng từ {tu} đến {den}
                </div>
              )}
            </div>
          ) : (
            <div>
              <label className={labelCls}>
                Tên phòng <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.phong_ten}
                onChange={(e) =>
                  setFormData({ ...formData, phong_ten: e.target.value })
                }
                className={inputCls}
                placeholder="VD: Phòng VIP 1"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Sức chứa (người)</label>
              <input
                type="number"
                min="1"
                value={formData.phong_succhua}
                onChange={(e) =>
                  setFormData({ ...formData, phong_succhua: e.target.value })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>
                Ngành dịch vụ <span className="text-red-500">*</span>
              </label>
              <select
                required
                value={formData.ndv_ma}
                onChange={(e) =>
                  setFormData({ ...formData, ndv_ma: e.target.value })
                }
                className={inputCls}
              >
                <option value="">-- Chọn ngành --</option>
                {options.ndv.map((o) => (
                  <option key={o.NDV_Ma} value={o.NDV_Ma}>
                    {o.NDV_Ten}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Danh mục phòng</label>
              <select
                value={formData.dmp_ma}
                onChange={(e) =>
                  setFormData({ ...formData, dmp_ma: e.target.value })
                }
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
                onChange={(e) =>
                  setFormData({ ...formData, lp_ma: e.target.value })
                }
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
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90 disabled:opacity-60"
            >
              {loading && (
                <span className="material-symbols-outlined animate-spin text-[18px]">
                  progress_activity
                </span>
              )}
              {loading ? "Đang lưu..." : "Xác nhận"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ThemPhongModal;
