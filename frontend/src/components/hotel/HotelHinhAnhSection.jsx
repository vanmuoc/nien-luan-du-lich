// src/components/hotel/HotelHinhAnhSection.jsx
import { useEffect, useRef, useState } from "react";
import CenterModal from "../common/CenterModal";
import { useConfirm } from "../../contexts/ConfirmContext";
import { assetUrl } from "../../config/assets";
import useHinhAnhKhachSan from "../../hooks/useHinhAnhKhachSan";
import { hinhAnhKhachSanService } from "../../services/khachsan/hinhAnhKhachSanService";

/** Trần ảnh giới thiệu của một khách sạn (UC-KS-HINHANHKS-01). */
const MAX_IMAGES = 20;
const MAX_FILES_PER_UPLOAD = 10;
const MAX_MOTA = 255;

const nutNhoCls =
  "inline-flex h-8 w-8 items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest text-on-surface-variant transition hover:border-primary/60 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40";

/** Nút nhỏ trong thẻ ảnh, có nhãn cho trình đọc màn hình. */
const NutAnh = ({ nhan, onClick, disabled, nguyHiem = false, children }) => (
  <button
    type="button"
    title={nhan}
    aria-label={nhan}
    onClick={onClick}
    disabled={disabled}
    className={`${nutNhoCls} ${nguyHiem ? "hover:border-red-400 hover:text-red-600" : ""}`}
  >
    <span className="material-symbols-outlined text-[18px]">{children}</span>
  </button>
);

/**
 * Ảnh giới thiệu khách sạn (UC-KS-HINHANHKS-01).
 *
 * - Khách sạn tự tải **nhiều ảnh + một ảnh chính**; ảnh chính dùng làm bìa trang công khai.
 * - Đổi ảnh **không cần duyệt lại** — ảnh hiện ngay với khách (chốt 17/12/2026).
 * - Tối đa 20 ảnh/khách sạn, 10 file mỗi lần thêm.
 * - Chỉ nhận props + gọi service của chính khách sạn (token quyết định `ks_ma`).
 */
const HotelHinhAnhSection = ({ showToast }) => {
  const confirm = useConfirm();
  const { data, loading, error, reload } = useHinhAnhKhachSan();

  const images = Array.isArray(data) ? data : [];

  const [addOpen, setAddOpen] = useState(false);
  const [files, setFiles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [dangLuu, setDangLuu] = useState(false);
  const [editing, setEditing] = useState(null);
  const [editMota, setEditMota] = useState("");

  const filesRef = useRef(files);
  const inputRef = useRef(null);

  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  // Thu hồi URL xem trước khi đóng trang (không rò rỉ bộ nhớ).
  useEffect(
    () => () => filesRef.current.forEach((item) => URL.revokeObjectURL(item.preview)),
    []
  );

  const resetFiles = () => {
    filesRef.current.forEach((item) => URL.revokeObjectURL(item.preview));
    setFiles([]);
    if (inputRef.current) inputRef.current.value = "";
  };

  const openAdd = () => {
    resetFiles();
    setAddOpen(true);
  };

  const closeAdd = () => {
    resetFiles();
    setAddOpen(false);
  };

  const chonTep = (event) => {
    const picked = Array.from(event.target.files || []);
    event.target.value = null;
    if (!picked.length) return;

    const conLai = MAX_IMAGES - images.length - files.length;
    if (conLai <= 0) {
      showToast(`Mỗi khách sạn chỉ được tối đa ${MAX_IMAGES} ảnh`, "error");
      return;
    }
    const nhanThem = picked.slice(0, Math.min(conLai, MAX_FILES_PER_UPLOAD));
    if (nhanThem.length < picked.length) {
      showToast(
        `Chỉ nhận thêm ${nhanThem.length} ảnh (tối đa ${MAX_IMAGES} ảnh/khách sạn, ${MAX_FILES_PER_UPLOAD} file mỗi lần)`,
        "error"
      );
    }

    setFiles((truoc) => [
      ...truoc,
      ...nhanThem.map((file) => ({
        file,
        preview: URL.createObjectURL(file),
        ten: file.name,
      })),
    ]);
  };

  const boTep = (index) => {
    setFiles((truoc) => {
      const item = truoc[index];
      if (item) URL.revokeObjectURL(item.preview);
      return truoc.filter((_, viTri) => viTri !== index);
    });
  };

  const themAnh = async () => {
    if (!files.length) {
      showToast("Vui lòng chọn ít nhất một ảnh", "error");
      return;
    }

    const formData = new FormData();
    files.forEach((item) => formData.append("images", item.file));

    setSaving(true);
    try {
      await hinhAnhKhachSanService.add(formData);
      showToast("Thêm ảnh khách sạn thành công!");
      closeAdd();
      reload();
    } catch (err) {
      showToast(err.response?.data?.message || "Lỗi khi thêm ảnh khách sạn", "error");
    } finally {
      setSaving(false);
    }
  };

  const datAnhChinh = async (image) => {
    if (image.haks_anhchinh || dangLuu) return;
    setDangLuu(true);
    try {
      await hinhAnhKhachSanService.update(image.haks_ma, { haks_anhchinh: true });
      showToast("Đã đặt ảnh chính!");
      reload();
    } catch (err) {
      showToast(err.response?.data?.message || "Lỗi khi đặt ảnh chính", "error");
    } finally {
      setDangLuu(false);
    }
  };

  const moSuaMota = (image) => {
    setEditing(image);
    setEditMota(image.haks_mota || "");
  };

  const luuMota = async () => {
    if (!editing) return;
    setDangLuu(true);
    try {
      const mota = editMota.trim();
      await hinhAnhKhachSanService.update(editing.haks_ma, {
        haks_mota: mota.length > MAX_MOTA ? mota.slice(0, MAX_MOTA) : mota,
      });
      showToast("Đã cập nhật mô tả ảnh!");
      setEditing(null);
      reload();
    } catch (err) {
      showToast(err.response?.data?.message || "Lỗi khi cập nhật ảnh", "error");
    } finally {
      setDangLuu(false);
    }
  };

  const diChuyen = async (index, buoc) => {
    const dich = index + buoc;
    if (dich < 0 || dich >= images.length || dangLuu) return;

    const sapXep = [...images];
    [sapXep[index], sapXep[dich]] = [sapXep[dich], sapXep[index]];

    setDangLuu(true);
    try {
      await hinhAnhKhachSanService.updateOrder({
        items: sapXep.map((image, viTri) => ({
          haks_ma: image.haks_ma,
          haks_sothutu: viTri,
        })),
      });
      showToast("Đã cập nhật thứ tự ảnh!");
      reload();
    } catch (err) {
      showToast(err.response?.data?.message || "Lỗi khi sắp xếp ảnh", "error");
    } finally {
      setDangLuu(false);
    }
  };

  const xoaAnh = async (image) => {
    if (dangLuu) return;
    const dongY = await confirm("Bạn có chắc chắn muốn xoá ảnh này khỏi khách sạn?", {
      title: "Xoá ảnh khách sạn",
      confirmText: "Xoá",
    });
    if (!dongY) return;

    setDangLuu(true);
    try {
      await hinhAnhKhachSanService.remove(image.haks_ma);
      showToast("Đã xoá ảnh khách sạn!");
      reload();
    } catch (err) {
      showToast(err.response?.data?.message || "Lỗi khi xoá ảnh", "error");
    } finally {
      setDangLuu(false);
    }
  };

  return (
    <section className="rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-on-surface">Ảnh giới thiệu khách sạn</h2>
          <p className="mt-1 max-w-reading text-sm text-on-surface-variant">
            Ảnh chính dùng làm ảnh bìa trang khách sạn công khai. Thay đổi hiện ngay, không cần duyệt
            lại. Tối đa {MAX_IMAGES} ảnh, mỗi lần thêm tối đa {MAX_FILES_PER_UPLOAD} ảnh.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          disabled={images.length >= MAX_IMAGES || loading}
          className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-on-primary transition hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[18px]">add_photo_alternate</span>
          Thêm ảnh
        </button>
      </div>

      <div className="mt-4">
        {loading && images.length === 0 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4" aria-hidden="true">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={`hks-skeleton-${index}`}
                className="h-40 animate-pulse rounded-xl border border-outline-variant/60 bg-surface-container-low"
              />
            ))}
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex flex-col items-center gap-2 rounded-xl border border-outline-variant bg-surface-container-low px-4 py-8 text-center"
          >
            <span className="material-symbols-outlined text-3xl text-outline-variant">error</span>
            <p className="text-sm text-on-surface-variant">{error}</p>
            <button
              type="button"
              onClick={reload}
              className="rounded-lg border border-outline-variant px-3 py-2 text-sm font-medium text-on-surface transition hover:bg-surface-container-lowest"
            >
              Thử lại
            </button>
          </div>
        ) : images.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-4 py-10 text-center">
            <span className="material-symbols-outlined text-4xl text-outline-variant">photo_library</span>
            <p className="max-w-reading text-sm text-on-surface-variant">
              Khách sạn chưa có ảnh giới thiệu. Trang công khai đang dùng ảnh phòng làm ảnh bìa.
            </p>
            <button
              type="button"
              onClick={openAdd}
              className="mt-1 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition hover:bg-primary-container"
            >
              Thêm ảnh đầu tiên
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {images.map((image, index) => (
              <figure
                key={image.haks_ma}
                className="flex flex-col overflow-hidden rounded-xl border border-outline-variant/70 bg-surface-container-lowest"
              >
                <div className="relative aspect-[16/10] w-full bg-surface-container-low">
                  {image.haks_link ? (
                    <img
                      src={assetUrl(image.haks_link)}
                      alt={image.haks_mota || `Ảnh khách sạn ${index + 1}`}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-outline">
                      <span className="material-symbols-outlined text-4xl">image</span>
                    </div>
                  )}
                  {image.haks_anhchinh ? (
                    <span className="absolute left-2 top-2 rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-on-primary">
                      Ảnh chính
                    </span>
                  ) : null}
                  <span className="absolute right-2 top-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                    {index + 1}
                  </span>
                </div>

                <figcaption className="flex flex-1 flex-col gap-2 p-2">
                  <p className="line-clamp-2 min-h-8 text-xs leading-relaxed text-on-surface-variant">
                    {image.haks_mota || "Chưa có mô tả"}
                  </p>

                  <div className="mt-auto flex flex-wrap items-center gap-1">
                    <NutAnh
                      nhan="Đặt làm ảnh chính"
                      onClick={() => datAnhChinh(image)}
                      disabled={image.haks_anhchinh === true || dangLuu}
                    >
                      star
                    </NutAnh>
                    <NutAnh nhan="Sửa mô tả ảnh" onClick={() => moSuaMota(image)} disabled={dangLuu}>
                      edit
                    </NutAnh>
                    <NutAnh
                      nhan="Đưa ảnh lên trước"
                      onClick={() => diChuyen(index, -1)}
                      disabled={index === 0 || dangLuu}
                    >
                      arrow_upward
                    </NutAnh>
                    <NutAnh
                      nhan="Đưa ảnh xuống sau"
                      onClick={() => diChuyen(index, 1)}
                      disabled={index === images.length - 1 || dangLuu}
                    >
                      arrow_downward
                    </NutAnh>
                    <NutAnh nhan="Xoá ảnh" onClick={() => xoaAnh(image)} disabled={dangLuu} nguyHiem>
                      delete
                    </NutAnh>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>

      {/* ===== Hộp thoại thêm ảnh ===== */}
      <CenterModal
        isOpen={addOpen}
        onClose={closeAdd}
        ariaLabel="Thêm ảnh giới thiệu khách sạn"
        size="lg"
      >
        <div className="flex items-start justify-between gap-3 border-b border-outline-variant/70 px-4 py-3">
          <div className="min-w-0">
            <h3 className="text-lg font-semibold text-on-surface">Thêm ảnh giới thiệu</h3>
            <p className="text-xs text-on-surface-variant">
              Còn thêm được {Math.max(0, MAX_IMAGES - images.length - files.length)} ảnh.
            </p>
          </div>
          <button
            type="button"
            onClick={closeAdd}
            aria-label="Đóng hộp thoại thêm ảnh"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-on-surface-variant transition hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3">
          <input
            ref={inputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={chonTep}
            aria-label="Chọn ảnh khách sạn"
            className="block w-full cursor-pointer rounded-lg border border-dashed border-outline-variant bg-surface-container-low px-3 py-6 text-sm text-on-surface-variant file:mr-3 file:rounded-lg file:border-0 file:bg-primary file:px-3 file:py-2 file:text-sm file:font-semibold file:text-on-primary hover:border-primary/60"
          />

          {files.length ? (
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {files.map((item, index) => (
                <li
                  key={`${item.ten}-${index}`}
                  className="group relative overflow-hidden rounded-lg border border-outline-variant/70"
                >
                  <img
                    src={item.preview}
                    alt={item.ten}
                    className="aspect-[4/3] w-full object-cover"
                  />
                  <span className="absolute left-1 top-1 rounded bg-black/55 px-1.5 py-0.5 text-[11px] font-medium text-white">
                    {index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => boTep(index)}
                    aria-label={`Bỏ ảnh ${item.ten}`}
                    className="absolute right-1 top-1 inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-red-600"
                  >
                    <span className="material-symbols-outlined text-[16px]">close</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          <p className="text-[11px] italic leading-relaxed text-outline">
            Ảnh đầu tiên tự thành ảnh chính nếu khách sạn chưa có ảnh chính. Ảnh jpeg/png/webp, tối đa
            5MB mỗi ảnh.
          </p>
        </div>

        <div className="flex flex-wrap justify-end gap-2 border-t border-outline-variant/70 px-4 py-3">
          <button
            type="button"
            onClick={closeAdd}
            className="rounded-lg border border-outline-variant px-4 py-2 text-sm font-medium text-on-surface transition hover:bg-surface-container-low"
          >
            Huỷ
          </button>
          <button
            type="button"
            onClick={themAnh}
            disabled={!files.length || saving}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Đang tải ảnh..." : files.length ? `Thêm ${files.length} ảnh` : "Thêm ảnh"}
          </button>
        </div>
      </CenterModal>

      {/* ===== Hộp thoại sửa mô tả ===== */}
      <CenterModal
        isOpen={Boolean(editing)}
        onClose={() => setEditing(null)}
        ariaLabel="Sửa mô tả ảnh khách sạn"
        size="md"
      >
        <div className="flex items-center justify-between border-b border-outline-variant/70 px-4 py-3">
          <h3 className="text-lg font-semibold text-on-surface">Mô tả ảnh</h3>
          <button
            type="button"
            onClick={() => setEditing(null)}
            aria-label="Đóng hộp thoại mô tả ảnh"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-on-surface-variant transition hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="space-y-2 px-4 py-3">
          <label htmlFor="hks-mota" className="mb-1 block text-sm font-medium text-on-surface">
            Mô tả (không bắt buộc)
          </label>
          <textarea
            id="hks-mota"
            value={editMota}
            onChange={(event) => setEditMota(event.target.value)}
            rows={3}
            maxLength={MAX_MOTA}
            placeholder="Ví dụ: Hồ bơi vô cực nhìn ra vịnh Nha Trang"
            className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface placeholder:text-outline focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          <p className="text-right text-[11px] text-outline">
            {editMota.length}/{MAX_MOTA}
          </p>
        </div>

        <div className="flex justify-end gap-2 border-t border-outline-variant/70 px-4 py-3">
          <button
            type="button"
            onClick={() => setEditing(null)}
            className="rounded-lg border border-outline-variant px-4 py-2 text-sm font-medium text-on-surface transition hover:bg-surface-container-low"
          >
            Huỷ
          </button>
          <button
            type="button"
            onClick={luuMota}
            disabled={dangLuu}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-50"
          >
            {dangLuu ? "Đang lưu..." : "Lưu mô tả"}
          </button>
        </div>
      </CenterModal>
    </section>
  );
};

export default HotelHinhAnhSection;
