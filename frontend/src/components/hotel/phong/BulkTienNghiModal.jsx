import { useState, useEffect } from "react";
import { tienNghiService } from "../../../services/san/tienNghiService";
import { inputCls, labelCls, primaryBtnCls, ghostBtnCls } from "./phongShared";

const BulkTienNghiModal = ({ isOpen, onClose, selectedMas, onSuccess }) => {
  const [options, setOptions] = useState([]);
  const [tnMa, setTnMa] = useState("");
  const [mota, setMota] = useState("");
  const [anhchinh, setAnhchinh] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (isOpen) {
      tienNghiService.lookup().then(setOptions);
      setTnMa("");
      setMota("");
      setAnhchinh(false);
      setFile(null);
      setPreview(null);
      setFormError("");
    }
  }, [isOpen]);

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (f) {
      setFile(f);
      setPreview(URL.createObjectURL(f));
    }
  };

  if (!isOpen) return null;

  const handleSave = async () => {
    setFormError("");
    if (!tnMa) {
      setFormError("Vui lòng chọn tiện nghi.");
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("phongMas", JSON.stringify(selectedMas));
      fd.append("tn_ma", tnMa);
      fd.append("mota", mota);
      fd.append("anhchinh", anhchinh);
      if (file) fd.append("image", file);

      await onSuccess(fd);
      onClose();
    } catch (error) {
      setFormError(error.response?.data?.message || "Lỗi khi lưu");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b flex justify-between items-center bg-slate-50 rounded-t-2xl">
          <div>
            <h3 className="font-bold text-lg text-slate-900">
              Thêm Tiện nghi Hàng loạt
            </h3>
            <p className="text-sm text-slate-500">
              Cộng dồn vào {selectedMas.length} phòng được chọn
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-slate-200 rounded-lg"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {formError && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600" role="alert">
              {formError}
            </p>
          )}

          <div>
            <label className={labelCls}>
              Chọn Tiện nghi <span className="text-red-500">*</span>
            </label>
            <select
              value={tnMa}
              onChange={(e) => setTnMa(e.target.value)}
              className={inputCls}
            >
              <option value="">-- Chọn tiện nghi --</option>
              {options.map((o) => (
                <option key={o.tn_ma} value={o.tn_ma}>
                  {o.tn_ten}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelCls}>Mô tả chi tiết</label>
            <input
              type="text"
              value={mota}
              onChange={(e) => setMota(e.target.value)}
              className={inputCls}
              placeholder="VD: Tốc độ cao 100Mbps..."
            />
          </div>

          <div>
            <label className={labelCls}>Hình ảnh (Áp dụng chung)</label>
            <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 cursor-pointer hover:border-blue-500">
              {preview ? (
                <img
                  src={preview}
                  alt="preview"
                  className="h-24 w-24 object-cover rounded-lg shadow-sm"
                />
              ) : (
                <>
                  <span className="material-symbols-outlined text-[32px] text-slate-400">
                    add_photo_alternate
                  </span>
                  <span className="text-sm text-slate-500">
                    Nhấn để chọn ảnh
                  </span>
                </>
              )}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
            </label>
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={anhchinh}
              onChange={(e) => setAnhchinh(e.target.checked)}
              className="w-4 h-4 accent-blue-500"
            />
            <span className="text-sm font-medium text-slate-700">
              Đặt làm ảnh chính
            </span>
          </label>
        </div>

        <div className="px-6 py-4 border-t bg-slate-50 rounded-b-2xl flex justify-end gap-3">
          <button onClick={onClose} className={ghostBtnCls}>
            Hủy
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className={primaryBtnCls}
          >
            {saving ? "Đang xử lý..." : "Áp dụng cho tất cả"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BulkTienNghiModal;
