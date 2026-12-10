import { useState, useEffect } from "react";
import tienNghiPhongService from "../../services/khachsan/tienNghiPhongService";
import tienNghiService from "../../services/san/tienNghiService";
import ToastNotification from "../common/Crud/ToastNotification";

const EMPTY_FORM = { tn_ma: "", pha_mota: "", pha_anhchinh: false };

const getImageUrl = (path) => {
  if (!path) return null;
  if (path.startsWith("http") || path.startsWith("blob:")) return path;
  const baseUrl = import.meta.env.VITE_API_URL
    ? import.meta.env.VITE_API_URL.replace("/api", "")
    : "http://localhost:8080";
  return `${baseUrl}${path.startsWith("/") ? "" : "/"}${path}`;
};

const TienNghiPhongDrawer = ({ isOpen, onClose, phong }) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  const [options, setOptions] = useState([]);
  const [formData, setFormData] = useState(EMPTY_FORM);

  const [imageFiles, setImageFiles] = useState([]);
  const [previews, setPreviews] = useState([]);

  const showToast = (msg, type = "success") => {
    setToast({ show: true, message: msg, type });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 3000);
  };

  const fetchData = async () => {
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

  const fetchOptions = async () => {
    try {
      const res = await tienNghiService.getAll();
      setOptions(res.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (isOpen && phong) {
      fetchData();
      fetchOptions();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, phong?.phong_ma]);

  const resetAddForm = () => {
    setFormData(EMPTY_FORM);
    setImageFiles([]);
    setPreviews([]);
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    setImageFiles(files);
    setPreviews(files.map((file) => URL.createObjectURL(file)));
  };

  const handleAddTienNghi = async () => {
    if (!formData.tn_ma)
      return showToast("Vui lòng chọn tiện nghi gốc.", "error");

    try {
      const fd = new FormData();
      fd.append("tn_ma", formData.tn_ma);
      fd.append("phong_ma", phong.phong_ma);
      fd.append("pha_mota", formData.pha_mota || "");
      fd.append("pha_anhchinh", formData.pha_anhchinh);

      if (imageFiles.length > 0) {
        imageFiles.forEach((file) => fd.append("images", file));
      }

      await tienNghiPhongService.addImage(fd);
      showToast("Thêm tiện nghi thành công!");
      setIsModalOpen(false);
      resetAddForm();
      fetchData();
    } catch (e) {
      showToast("Lỗi khi thêm", "error");
    }
  };

  const handleRemove = async (tn_ma) => {
    if (
      window.confirm("Bạn có chắc chắn muốn gỡ bỏ tiện nghi này khỏi phòng?")
    ) {
      try {
        await tienNghiPhongService.removeTienNghi(phong.phong_ma, tn_ma);
        showToast("Đã gỡ tiện nghi!");
        fetchData();
      } catch (e) {
        showToast("Lỗi khi gỡ", "error");
      }
    }
  };

  const grouped = data.reduce((acc, cur) => {
    if (!acc[cur.tn_ma]) acc[cur.tn_ma] = { tn_ten: cur.tn_ten, images: [] };
    acc[cur.tn_ma].images.push(cur);
    return acc;
  }, {});

  if (!isOpen) return null;

  const soTienNghi = Object.keys(grouped).length;

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm"
        onClick={onClose}
      />
      <aside className="fixed right-0 top-0 z-50 flex h-full w-full max-w-lg flex-col bg-slate-50 shadow-2xl">
        <div className="border-b border-slate-200 bg-white px-5 py-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-primary">
                Tiện nghi phòng
              </p>
              <h2 className="text-xl font-bold text-slate-900">
                {phong?.phong_ten || "..."}
              </h2>
              <p className="text-xs text-slate-500">
                Mã phòng: <span className="font-mono">{phong?.phong_ma}</span> ·{" "}
                {soTienNghi} tiện nghi
              </p>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary/40 py-3 text-sm font-semibold text-primary transition hover:border-primary hover:bg-primary/5"
          >
            <span className="material-symbols-outlined text-[20px]">
              add_circle
            </span>
            Thêm Tiện nghi
          </button>

          {loading ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Đang tải...
            </p>
          ) : data.length === 0 ? (
            <div className="flex flex-col items-center py-12 text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <span className="material-symbols-outlined text-[28px]">
                  wifi_off
                </span>
              </div>
              <p className="text-sm font-medium text-slate-700">
                Chưa có tiện nghi nào
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Thêm tiện nghi đầu tiên cho phòng này.
              </p>
            </div>
          ) : (
            Object.keys(grouped).map((tn_ma) => (
              <div
                key={tn_ma}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 font-semibold text-slate-900">
                    <span className="material-symbols-outlined text-[18px] text-primary">
                      check_circle
                    </span>
                    {grouped[tn_ma].tn_ten}
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                      {grouped[tn_ma].images.length} ảnh
                    </span>
                  </h3>
                  <button
                    onClick={() => handleRemove(tn_ma)}
                    className="rounded-lg px-2 py-1 text-xs font-medium text-red-500 transition hover:bg-red-50"
                  >
                    Gỡ bỏ
                  </button>
                </div>

                <div className="flex gap-2 overflow-x-auto pb-1">
                  {grouped[tn_ma].images.map((img) => (
                    <div
                      key={img.pha_ma}
                      className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                    >
                      {img.pha_link ? (
                        <img
                          src={getImageUrl(img.pha_link)}
                          alt={img.pha_mota || "tiện nghi"}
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
                        <span className="absolute left-1 top-1 rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-900">
                          Chính
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </aside>

      {isModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => setIsModalOpen(false)}
          />
          <div className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl">
            <div className="border-b border-slate-100 px-6 py-4">
              <h3 className="text-lg font-bold text-slate-900">
                Thêm Tiện nghi mới
              </h3>
            </div>

            <div className="max-h-[70vh] space-y-5 overflow-y-auto p-6">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Tiện nghi gốc <span className="text-red-500">*</span>
                </label>
                <select
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
                  value={formData.tn_ma}
                  onChange={(e) =>
                    setFormData({ ...formData, tn_ma: e.target.value })
                  }
                >
                  <option value="">-- Chọn --</option>
                  {options.map((o) => (
                    <option key={o.tn_ma} value={o.tn_ma}>
                      {o.tn_ten}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Mô tả chi tiết
                </label>
                <input
                  type="text"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
                  placeholder="VD: Tốc độ cao 100Mbps..."
                  value={formData.pha_mota}
                  onChange={(e) =>
                    setFormData({ ...formData, pha_mota: e.target.value })
                  }
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Hình ảnh{" "}
                  <span className="font-normal text-slate-400">
                    (Chọn được nhiều)
                  </span>
                </label>
                <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 text-center transition hover:border-primary">
                  {previews.length > 0 ? (
                    <div className="flex flex-wrap justify-center gap-2">
                      {previews.map((src, idx) => (
                        <img
                          key={idx}
                          src={src}
                          alt="preview"
                          className="h-16 w-16 rounded-lg object-cover"
                        />
                      ))}
                    </div>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[32px] text-slate-400">
                        add_photo_alternate
                      </span>
                      <span className="text-sm text-slate-500">
                        Nhấn để chọn ảnh (Tối đa 10)
                      </span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="text-sm font-medium text-slate-700">
                  Đặt làm ảnh chính
                </span>
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-primary"
                  checked={formData.pha_anhchinh}
                  onChange={(e) =>
                    setFormData({ ...formData, pha_anhchinh: e.target.checked })
                  }
                />
              </label>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 px-6 py-4">
              <button
                onClick={() => setIsModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                onClick={handleAddTienNghi}
                className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
              >
                Lưu
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastNotification toast={toast} />
    </>
  );
};

export default TienNghiPhongDrawer;
