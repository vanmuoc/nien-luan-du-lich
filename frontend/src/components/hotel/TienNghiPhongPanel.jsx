import { useState, useEffect } from "react";
import tienNghiPhongService from "../../services/khachsan/tienNghiPhongService";
import tienNghiService from "../../services/san/tienNghiService";
import ToastNotification from "../common/Crud/ToastNotification";

const EMPTY_FORM = { tn_ma: "" };

const getImageUrl = (path) => {
  if (!path) return null;
  if (path.startsWith("http") || path.startsWith("blob:")) return path;
  const baseUrl = import.meta.env.VITE_API_URL
    ? import.meta.env.VITE_API_URL.replace("/api", "")
    : "http://localhost:8080";
  return `${baseUrl}${path.startsWith("/") ? "" : "/"}${path}`;
};

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10";

const TienNghiPhongPanel = ({ phong, onClose }) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState([]);

  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);

  // Quản lý danh sách ảnh: { file, preview, mota, isMain }
  const [images, setImages] = useState([]);

  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 3000);
  };

  const fetchData = async () => {
    // Chốt chặn an toàn: Không gọi API nếu không có phong
    if (!phong || !phong.phong_ma) return;
    try {
      setLoading(true);
      const res = await tienNghiPhongService.getByPhong(phong.phong_ma);
      setData(res.data || []);
    } catch (e) {
      showToast("Lỗi tải dữ liệu", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [phong?.phong_ma]);

  useEffect(() => {
    tienNghiService
      .getAll()
      .then((res) => setOptions(res.data || []))
      .catch((e) => console.error(e));
  }, []);

  const resetForm = () => {
    setFormData(EMPTY_FORM);
    images.forEach((img) => URL.revokeObjectURL(img.preview));
    setImages([]);
    setShowForm(false);
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    // Thêm ảnh mới vào mảng hiện tại
    const newImages = files.map((file, index) => ({
      file,
      preview: URL.createObjectURL(file),
      mota: "",
      // Nếu đây là ảnh đầu tiên được thêm vào, tự động chọn làm ảnh chính
      isMain: images.length === 0 && index === 0,
    }));

    setImages((prev) => [...prev, ...newImages]);
    e.target.value = null; // Reset input để có thể chọn tiếp cùng 1 file
  };

  const handleRemoveImage = (index) => {
    URL.revokeObjectURL(images[index].preview);
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  // Chọn 1 ảnh làm ảnh chính (xóa isMain của các ảnh khác)
  const handleSetMainImage = (index) => {
    setImages((prev) =>
      prev.map((img, i) => ({ ...img, isMain: i === index })),
    );
  };

  const handleImageMotaChange = (index, value) => {
    setImages((prev) =>
      prev.map((img, i) => (i === index ? { ...img, mota: value } : img)),
    );
  };

  const handleAdd = async () => {
    if (!formData.tn_ma)
      return showToast("Vui lòng chọn tiện nghi gốc.", "error");
    if (!phong || !phong.phong_ma)
      return showToast("Lỗi: Không tìm thấy thông tin phòng.", "error");

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("tn_ma", formData.tn_ma);
      fd.append("phong_ma", phong.phong_ma);

      // Nếu có ảnh, đính kèm file và metadata (mô tả + ảnh chính)
      if (images.length > 0) {
        images.forEach((img) => fd.append("images", img.file));

        const metadata = images.map((img) => ({
          mota: img.mota,
          anhchinh: img.isMain,
        }));
        fd.append("metadata", JSON.stringify(metadata));
      }

      await tienNghiPhongService.addImage(fd);
      showToast("Thêm tiện nghi thành công!");
      resetForm();
      fetchData();
    } catch (e) {
      showToast(e.response?.data?.message || "Lỗi khi thêm", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveTienNghi = async (tn_ma) => {
    if (
      !window.confirm("Bạn có chắc chắn muốn gỡ bỏ tiện nghi này khỏi phòng?")
    )
      return;
    try {
      await tienNghiPhongService.removeTienNghi(phong.phong_ma, tn_ma);
      showToast("Đã gỡ tiện nghi!");
      fetchData();
    } catch (e) {
      showToast("Lỗi khi gỡ", "error");
    }
  };

  const groups = Object.entries(
    data.reduce((acc, cur) => {
      if (!acc[cur.tn_ma]) acc[cur.tn_ma] = { tn_ten: cur.tn_ten, images: [] };
      acc[cur.tn_ma].images.push(cur);
      return acc;
    }, {}),
  );

  return (
    <section className="flex max-h-[calc(100vh-7rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-start justify-between gap-3 border-b border-slate-100 p-5">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            Tiện nghi phòng
          </p>
          <h2 className="truncate text-xl font-bold text-slate-900">
            {phong?.phong_ten || "Đang tải..."}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Mã <span className="font-mono">{phong?.phong_ma}</span> ·{" "}
            {groups.length} loại tiện nghi
          </p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        )}
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        {!showForm ? (
          <button
            onClick={() => setShowForm(true)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary/40 py-3 text-sm font-semibold text-primary transition hover:border-primary hover:bg-primary/5"
          >
            <span className="material-symbols-outlined text-[20px]">
              add_circle
            </span>
            Thêm tiện nghi
          </button>
        ) : (
          <div className="space-y-4 rounded-2xl border border-primary/20 bg-primary/5 p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">
                Thêm tiện nghi mới
              </h3>
              <button
                onClick={resetForm}
                className="text-xs font-medium text-slate-500 hover:text-slate-700"
              >
                Hủy
              </button>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Tiện nghi gốc <span className="text-red-500">*</span>
              </label>
              <select
                className={inputCls}
                value={formData.tn_ma}
                onChange={(e) =>
                  setFormData({ ...formData, tn_ma: e.target.value })
                }
              >
                <option value="">-- Chọn tiện nghi --</option>
                {options.map((o) => (
                  <option key={o.tn_ma} value={o.tn_ma}>
                    {o.tn_ten}
                  </option>
                ))}
              </select>
            </div>

            {/* KHU VỰC CHỌN VÀ HIỂN THỊ ẢNH (CÓ MÔ TẢ VÀ CHỌN ẢNH CHÍNH RIÊNG) */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Hình ảnh & Mô tả chi tiết
              </label>

              {images.length > 0 && (
                <div className="mb-3 space-y-3">
                  {images.map((img, idx) => (
                    <div
                      key={idx}
                      className="flex gap-3 rounded-xl border border-slate-200 bg-white p-3"
                    >
                      {/* Ảnh Preview */}
                      <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-slate-200">
                        <img
                          src={img.preview}
                          alt="preview"
                          className="h-full w-full object-cover"
                        />
                        <button
                          onClick={() => handleRemoveImage(idx)}
                          className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white shadow-sm hover:bg-red-600"
                          title="Xóa ảnh này"
                        >
                          <span className="material-symbols-outlined text-[14px]">
                            close
                          </span>
                        </button>
                      </div>

                      {/* Nhập mô tả & Chọn ảnh chính */}
                      <div className="flex flex-1 flex-col justify-between">
                        <input
                          type="text"
                          placeholder="Nhập mô tả cho ảnh này..."
                          className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
                          value={img.mota}
                          onChange={(e) =>
                            handleImageMotaChange(idx, e.target.value)
                          }
                        />

                        <label className="mt-2 flex cursor-pointer items-center gap-2">
                          <input
                            type="radio"
                            name="mainImage"
                            checked={img.isMain}
                            onChange={() => handleSetMainImage(idx)}
                            className="h-4 w-4 accent-primary"
                          />
                          <span
                            className={`text-sm ${img.isMain ? "font-semibold text-primary" : "text-slate-600"}`}
                          >
                            Chọn làm ảnh chính
                          </span>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-white py-3 text-sm font-medium text-slate-600 transition hover:border-primary hover:bg-slate-50">
                <span className="material-symbols-outlined text-[20px]">
                  add_photo_alternate
                </span>
                Thêm ảnh mới
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageChange}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-primary/10">
              <button
                onClick={resetForm}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                onClick={handleAdd}
                disabled={saving}
                className="rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
              >
                {saving ? "Đang lưu..." : "Lưu tiện nghi"}
              </button>
            </div>
          </div>
        )}

        {/* HIỂN THỊ DANH SÁCH TIỆN NGHI ĐÃ CÓ */}
        {loading ? (
          <p className="py-8 text-center text-sm text-slate-500">Đang tải...</p>
        ) : groups.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-center">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <span className="material-symbols-outlined text-[28px]">
                wifi_off
              </span>
            </div>
            <p className="text-sm font-medium text-slate-700">
              Phòng này chưa có tiện nghi
            </p>
          </div>
        ) : (
          groups.map(([tn_ma, group]) => (
            <div
              key={tn_ma}
              className="rounded-2xl border border-slate-200 p-4"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="flex min-w-0 items-center gap-2 font-semibold text-slate-900">
                  <span className="material-symbols-outlined shrink-0 text-[18px] text-emerald-600">
                    check_circle
                  </span>
                  <span className="truncate">{group.tn_ten}</span>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                    {group.images.length} ảnh
                  </span>
                </h3>
                <button
                  onClick={() => handleRemoveTienNghi(tn_ma)}
                  className="shrink-0 rounded-lg px-2 py-1 text-xs font-medium text-red-500 transition hover:bg-red-50"
                >
                  Gỡ bỏ
                </button>
              </div>

              <div className="flex gap-3 overflow-x-auto pb-2">
                {group.images.map((img) => (
                  <div key={img.pha_ma} className="w-32 shrink-0 space-y-1">
                    <div className="relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                      {img.pha_link ? (
                        <img
                          src={getImageUrl(img.pha_link)}
                          alt={img.pha_mota || group.tn_ten}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-400">
                          <span className="material-symbols-outlined">
                            image
                          </span>
                        </div>
                      )}
                      {img.pha_anhchinh && (
                        <span className="absolute left-1 top-1 rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-900 shadow-sm">
                          Chính
                        </span>
                      )}
                    </div>
                    {img.pha_mota && (
                      <p
                        className="truncate text-xs text-slate-600"
                        title={img.pha_mota}
                      >
                        {img.pha_mota}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      <ToastNotification toast={toast} />
    </section>
  );
};

export default TienNghiPhongPanel;
