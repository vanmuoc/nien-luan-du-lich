import { useState, useEffect } from "react";

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 transition focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10";
const labelCls = "mb-1.5 block text-sm font-medium text-slate-700";

const ThemTangModal = ({ isOpen, onClose, onSubmit, khuTen }) => {
  const [mode, setMode] = useState("single");
  const [formData, setFormData] = useState({
    tang_ten: "",
    tu_tang: "",
    den_tang: "",
    tien_to: "", // ✅ Thêm tiền tố
    hau_to: "", // ✅ Thêm hậu tố
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMode("single");
      setFormData({
        tang_ten: "",
        tu_tang: "",
        den_tang: "",
        tien_to: "",
        hau_to: "",
      });
      setError("");
      setLoading(false);
    }
  }, [isOpen]);

  // A11Y-04: đóng hộp thoại bằng `Esc`.
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const soTangSeTao =
    mode === "range" &&
    formData.tu_tang !== "" &&
    formData.den_tang !== "" &&
    Number(formData.den_tang) >= Number(formData.tu_tang)
      ? Number(formData.den_tang) - Number(formData.tu_tang) + 1
      : 0;

  // Hàm tạo tên preview
  const getDemoName = (index) => {
    const prefix = formData.tien_to.trim();
    const suffix = formData.hau_to.trim();
    if (!prefix && !suffix) return `${index}`;
    return `${prefix}${index}${suffix}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (mode === "single") {
      if (!formData.tang_ten.trim()) return setError("Vui lòng nhập tên tầng.");
    } else {
      if (formData.tu_tang === "" || formData.den_tang === "")
        return setError("Vui lòng nhập đủ 2 ô.");
      if (Number(formData.tu_tang) > Number(formData.den_tang))
        return setError("Từ tầng phải nhỏ hơn hoặc bằng Đến tầng.");
    }

    setLoading(true);
    try {
      if (mode === "single") {
        await onSubmit({ mode: "single", tang_ten: formData.tang_ten });
      } else {
        await onSubmit({
          mode: "bulk",
          tu_tang: formData.tu_tang,
          den_tang: formData.den_tang,
          tien_to: formData.tien_to,
          hau_to: formData.hau_to,
        });
      }
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Lỗi khi thêm tầng");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-y-0 right-0 z-50 flex items-center justify-center p-4"
      style={{ left: "var(--sidebar-offset, 0px)" }}
    >
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative max-h-[80dvh] w-full max-w-md overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <span className="material-symbols-outlined">layers</span>
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Thêm Tầng Mới
              </h2>
              <p className="text-xs text-slate-500">
                Thuộc khu:{" "}
                <span className="font-semibold text-blue-600">{khuTen}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 text-sm text-red-600">
              <span className="material-symbols-outlined text-[18px]">
                error
              </span>
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            {[
              { key: "single", label: "Thêm 1 tầng", icon: "looks_one" },
              { key: "range", label: "Thêm hàng loạt", icon: "stacks" },
            ].map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setMode(m.key)}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-medium transition ${mode === m.key ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
              >
                <span className="material-symbols-outlined text-[18px]">
                  {m.icon}
                </span>
                {m.label}
              </button>
            ))}
          </div>

          {mode === "single" ? (
            <div>
              <label className={labelCls}>
                Tên tầng <span className="text-red-500">*</span>
              </label>
              <input
                type="text" // ✅ Đổi thành text để cho phép nhập chữ
                autoFocus
                value={formData.tang_ten}
                onChange={(e) =>
                  setFormData({ ...formData, tang_ten: e.target.value })
                }
                className={inputCls}
                placeholder="VD: 1, 2, Tầng Trệt, Gác Mái..."
              />
            </div>
          ) : (
            <div className="space-y-3">
              {/* ✅ THÊM Ô TIỀN TỐ / HẬU TỐ */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Tiền tố</label>
                  <input
                    type="text"
                    placeholder="VD: Tầng, Lầu, A..."
                    value={formData.tien_to}
                    onChange={(e) =>
                      setFormData({ ...formData, tien_to: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Hậu tố</label>
                  <input
                    type="text"
                    placeholder="VD: -A, -Khu B..."
                    value={formData.hau_to}
                    onChange={(e) =>
                      setFormData({ ...formData, hau_to: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>
                    Từ số <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.tu_tang}
                    onChange={(e) =>
                      setFormData({ ...formData, tu_tang: e.target.value })
                    }
                    className={inputCls}
                    placeholder="VD: 1"
                  />
                </div>
                <div>
                  <label className={labelCls}>
                    Đến số <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.den_tang}
                    onChange={(e) =>
                      setFormData({ ...formData, den_tang: e.target.value })
                    }
                    className={inputCls}
                    placeholder="VD: 5"
                  />
                </div>
              </div>

              {soTangSeTao > 0 && (
                <div className="flex items-center gap-2 rounded-xl bg-blue-50 px-3 py-2.5 text-sm text-blue-600">
                  <span className="material-symbols-outlined text-[18px]">
                    info
                  </span>
                  <span>
                    Sẽ tạo <strong>{soTangSeTao}</strong> tầng:
                    <strong>
                      {" "}
                      {getDemoName(formData.tu_tang)} ...{" "}
                      {getDemoName(formData.den_tang)}
                    </strong>
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
            >
              {loading && (
                <span className="material-symbols-outlined animate-spin text-[18px]">
                  progress_activity
                </span>
              )}
              Xác nhận thêm
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ThemTangModal;
