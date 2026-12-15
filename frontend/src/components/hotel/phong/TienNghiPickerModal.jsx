import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { moTaPhong } from "../../../utils/nhanPhong";
import {
  Modal,
  iconForTienNghi,
  inputCls,
  labelCls,
  primaryBtnCls,
  ghostBtnCls,
} from "./phongShared";

/** Mỗi tiện nghi tối đa 10 ảnh trong một lần thêm (khớp validator backend). */
const MAX_IMAGES_PER_AMENITY = 10;

/** So khớp tìm kiếm không phân biệt hoa/thường và dấu tiếng Việt. */
const normalizeText = (value = "") =>
  String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

/**
 * Hộp thoại chọn **nhiều tiện nghi** kèm ảnh — dùng chung cho:
 * - tạo phòng (`mode="draft"`): lưu vào nháp, chưa gọi API;
 * - phòng đã tạo (`mode="single"`): thêm tiện nghi cho một phòng;
 * - hàng loạt (`mode="bulk"`, `totalRooms=N`): thêm cho nhiều phòng đã chọn.
 *
 * Component chỉ giữ trạng thái chọn/ảnh; việc upload + gọi API do `onSave` của
 * phụ huynh đảm nhiệm (component đóng khi `onSave` hoàn tất).
 */
const TienNghiPickerModal = ({
  onClose,
  title = "Thêm tiện nghi cho phòng",
  subtitle,
  options = [],
  preset = null,
  existingCounts = null,
  existingRooms = null,
  rooms = [],
  totalRooms = 0,
  mode = "single",
  shareNote = "",
  loading = false,
  loadError = "",
  onReload,
  onSave,
  showToast,
}) => {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(() =>
    preset
      ? [{ tn_ma: preset.tn_ma, tn_ten: preset.tn_ten, images: [] }]
      : [],
  );
  const [saving, setSaving] = useState(false);
  /** Popup chi tiết "Đã có / Chưa có" đang mở: `{ tnMa, left, top, width, maxH }`. */
  const [detail, setDetail] = useState(null);
  /** Phòng đang được tô sáng (bấm chip tên phòng ở banner). */
  const [highlightMa, setHighlightMa] = useState("");
  const [narrow, setNarrow] = useState(
    () => window.matchMedia("(max-width: 639px)").matches,
  );
  const detailRef = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const onChange = (event) => setNarrow(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Đóng popup chi tiết: bấm ra ngoài, Esc, cuộn hoặc đổi kích thước.
  useEffect(() => {
    if (!detail) return;
    const onPointerDown = (event) => {
      if (detailRef.current?.contains(event.target)) return;
      if (event.target.closest?.("[data-tn-badge],[data-room-chip]")) return;
      setDetail(null);
    };
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      // Chặn trước khi tới `Modal` (nghe Esc ở pha bubble trên window) để chỉ
      // đóng popup chi tiết, không đóng cả hộp thoại và mất tiện nghi đã chọn.
      event.preventDefault();
      event.stopPropagation();
      setDetail(null);
    };
    const onScroll = (event) => {
      if (detailRef.current?.contains(event.target)) return;
      setDetail(null);
    };
    const onResize = () => setDetail(null);

    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [detail]);

  // URL xem trước của file đang chờ lưu — thu hồi khi đóng hộp thoại/unmount.
  const previewsRef = useRef([]);
  useEffect(
    () => () => previewsRef.current.forEach((url) => URL.revokeObjectURL(url)),
    [],
  );

  const isBulk = mode === "bulk" && totalRooms > 0;

  const filteredOptions = useMemo(() => {
    const keyword = normalizeText(search);
    if (!keyword) return options;
    return options.filter((option) =>
      normalizeText(option.tn_ten).includes(keyword),
    );
  }, [options, search]);

  const countOf = (tnMa) => existingCounts?.[tnMa] || 0;

  const roomsWith = (tnMa) => new Set(existingRooms?.[tnMa] || []);

  /**
   * Mở popup chi tiết; `anchor` là phần tử bấm (badge hoặc chip phòng).
   * Popup được portal ra `body` và định vị theo khung nhìn để không bị
   * `overflow-hidden`/`transform` của hộp thoại cha cắt hoặc lệch toạ độ.
   */
  const openDetailAt = (tnMa, anchor) => {
    if (narrow) {
      setDetail({ tnMa });
      return;
    }
    const rect = anchor.getBoundingClientRect();
    const width = Math.min(340, window.innerWidth - 24);
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const below = spaceBelow >= Math.min(240, spaceAbove);
    const maxH = Math.max(
      120,
      Math.min(
        360,
        window.innerHeight - 24,
        below ? spaceBelow : spaceAbove,
      ),
    );

    setDetail({
      tnMa,
      left: Math.min(
        Math.max(12, rect.left),
        Math.max(12, window.innerWidth - width - 12),
      ),
      top: below ? rect.bottom + 6 : Math.max(12, rect.top - 6),
      width,
      maxH,
      below,
    });
  };

  const handleBadgeClick = (event, tnMa) => {
    event.stopPropagation();
    if (detail?.tnMa === tnMa) {
      setDetail(null);
      return;
    }
    openDetailAt(tnMa, event.currentTarget);
  };

  /** Bấm chip tên phòng: tô sáng phòng + mở tiện nghi đầu tiên phòng đó còn thiếu. */
  const handleRoomChip = (event, room) => {
    setHighlightMa(room.phong_ma);
    const missing = [...filteredOptions, ...options].find(
      (option) =>
        !selected.some((item) => item.tn_ma === option.tn_ma) &&
        !roomsWith(option.tn_ma).has(room.phong_ma),
    );
    if (!missing) {
      showToast?.(`Phòng ${moTaPhong(room)} đã có đủ tiện nghi.`);
      return;
    }
    openDetailAt(missing.tn_ma, event.currentTarget);
  };

  const renderRoomDetail = (tnMa) => {
    const option = options.find((item) => item.tn_ma === tnMa);
    if (!option) return null;
    const have = roomsWith(tnMa);
    const coRooms = rooms.filter((room) => have.has(room.phong_ma));
    const thieuRooms = rooms.filter((room) => !have.has(room.phong_ma));

    const chipCls = (room) =>
      `rounded-full border px-2 py-0.5 text-xs ${
        highlightMa === room.phong_ma
          ? "border-blue-400 bg-blue-50 font-semibold text-blue-700 ring-2 ring-blue-300"
          : "border-slate-200 bg-white text-slate-600"
      }`;

    return (
      <>
        <div className="mb-2 flex items-start justify-between gap-2 border-b border-slate-100 pb-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="material-symbols-outlined shrink-0 text-[18px] text-blue-600">
              {iconForTienNghi(option.tn_ten)}
            </span>
            <span className="min-w-0 break-words text-sm font-semibold text-slate-800">
              {option.tn_ten}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setDetail(null)}
            title="Đóng chi tiết"
            className="shrink-0 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        </div>

        <p className="mb-1 text-xs font-semibold text-emerald-700">
          Đã có ({coRooms.length})
        </p>
        {coRooms.length > 0 ? (
          <div className="mb-3 flex flex-wrap gap-1">
            {coRooms.map((room) => (
              <span key={room.phong_ma} className={chipCls(room)}>
                {moTaPhong(room)}
              </span>
            ))}
          </div>
        ) : (
          <p className="mb-3 text-xs italic text-slate-400">
            Chưa phòng nào có tiện nghi này.
          </p>
        )}

        <p className="mb-1 text-xs font-semibold text-slate-500">
          Chưa có ({thieuRooms.length})
        </p>
        {thieuRooms.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {thieuRooms.map((room) => (
              <span key={room.phong_ma} className={chipCls(room)}>
                {moTaPhong(room)}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs italic text-emerald-600">
            Tất cả {rooms.length} phòng đã có tiện nghi này.
          </p>
        )}
      </>
    );
  };

  const trackPreview = (file) => {
    const url = URL.createObjectURL(file);
    previewsRef.current.push(url);
    return url;
  };

  const toggleAmenity = (option) => {
    const exists = selected.find((item) => item.tn_ma === option.tn_ma);
    if (exists) {
      exists.images.forEach((image) => URL.revokeObjectURL(image.preview));
      setSelected((prev) => prev.filter((item) => item.tn_ma !== option.tn_ma));
      return;
    }
    setSelected((prev) => [
      ...prev,
      { tn_ma: option.tn_ma, tn_ten: option.tn_ten, images: [] },
    ]);
  };

  const updateSelectedImages = (tnMa, updater) =>
    setSelected((prev) =>
      prev.map((item) =>
        item.tn_ma === tnMa ? { ...item, images: updater(item.images) } : item,
      ),
    );

  const handleFiles = (tnMa, event) => {
    const item = selected.find((entry) => entry.tn_ma === tnMa);
    const fileList = Array.from(event.target.files || []).filter((file) =>
      file.type.startsWith("image/"),
    );
    event.target.value = null;
    if (!item || fileList.length === 0) return;

    const room = MAX_IMAGES_PER_AMENITY - item.images.length;
    if (room <= 0) {
      showToast?.(
        `Mỗi tiện nghi chỉ được tối đa ${MAX_IMAGES_PER_AMENITY} ảnh.`,
        "error",
      );
      return;
    }
    if (fileList.length > room) {
      showToast?.(`Chỉ nhận thêm ${room} ảnh cho tiện nghi này.`, "error");
    }

    const additions = fileList.slice(0, room).map((file, index) => ({
      key: `${tnMa}-${Date.now()}-${index}-${Math.random().toString(16).slice(2, 8)}`,
      file,
      preview: trackPreview(file),
      mota: "",
      isMain: item.images.length === 0 && index === 0,
    }));

    updateSelectedImages(tnMa, (list) => [...list, ...additions]);
  };

  const handleRemoveImage = (tnMa, key) => {
    const item = selected.find((entry) => entry.tn_ma === tnMa);
    const target = item?.images.find((image) => image.key === key);
    if (target) URL.revokeObjectURL(target.preview);

    updateSelectedImages(tnMa, (list) => {
      const remaining = list.filter((image) => image.key !== key);
      // Luôn còn đúng một ảnh chính: xoá ảnh chính thì ảnh đầu tiên lên thay.
      if (remaining.some((image) => image.isMain)) return remaining;
      return remaining.map((image, index) => ({
        ...image,
        isMain: index === 0,
      }));
    });
  };

  const handleSetMain = (tnMa, key) =>
    updateSelectedImages(tnMa, (list) =>
      list.map((image) => ({ ...image, isMain: image.key === key })),
    );

  const handleMota = (tnMa, key, value) =>
    updateSelectedImages(tnMa, (list) =>
      list.map((image) =>
        image.key === key ? { ...image, mota: value } : image,
      ),
    );

  const handleMoveFileImage = (tnMa, key, direction) =>
    updateSelectedImages(tnMa, (list) => {
      const from = list.findIndex((image) => image.key === key);
      const to =
        direction === "top" ? 0 : direction === "up" ? from - 1 : from + 1;
      if (from < 0 || to < 0 || to >= list.length || to === from) return list;
      const next = [...list];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });

  const handleSave = async () => {
    if (selected.length === 0) {
      showToast?.("Vui lòng chọn ít nhất một tiện nghi.", "error");
      return;
    }
    setSaving(true);
    try {
      await onSave(selected);
    } catch {
      // Phụ huynh đã hiển thị thông báo lỗi; giữ hộp thoại để sửa.
    } finally {
      setSaving(false);
    }
  };

  let saveLabel = "Lưu tiện nghi";
  if (saving) saveLabel = "Đang lưu...";
  else if (preset) saveLabel = "Lưu ảnh";
  else if (mode === "draft")
    saveLabel = `Lưu nháp${selected.length ? ` (${selected.length})` : ""}`;
  else if (isBulk)
    saveLabel = `Lưu cho ${totalRooms} phòng${selected.length ? ` (${selected.length})` : ""}`;
  else if (selected.length) saveLabel = `Lưu ${selected.length} tiện nghi`;

  const showGrid = !preset;
  const disabledSave =
    saving ||
    selected.length === 0 ||
    (!!preset && selected[0]?.images.length === 0);

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      maxWidth="max-w-[80vw]"
      maxHeight="max-h-[80dvh]"
      footer={
        <>
          <button type="button" onClick={onClose} className={ghostBtnCls}>
            Hủy
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={disabledSave}
            className={primaryBtnCls}
          >
            {saveLabel}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        {shareNote && (
          <p className="flex items-start gap-1.5 rounded-sm border border-dashed border-blue-300 bg-blue-50 px-3 py-2 text-xs text-blue-700">
            <span className="material-symbols-outlined text-[16px]">info</span>
            <span className="min-w-0">{shareNote}</span>
          </p>
        )}

        {isBulk && rooms.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-slate-500">
              Phòng đang chọn:
            </span>
            {rooms.map((room) => (
              <button
                key={room.phong_ma}
                type="button"
                data-room-chip={room.phong_ma}
                aria-pressed={highlightMa === room.phong_ma}
                onClick={(event) => handleRoomChip(event, room)}
                title={`Xem tiện nghi ${moTaPhong(room)} còn thiếu`}
                className={`max-w-full truncate rounded-full border px-2 py-0.5 text-xs transition ${
                  highlightMa === room.phong_ma
                    ? "border-blue-400 bg-blue-50 font-semibold text-blue-700"
                    : "border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:bg-blue-50/60"
                }`}
              >
                {moTaPhong(room)}
              </button>
            ))}
          </div>
        )}

        {showGrid && (
          <div>
            <label className={labelCls}>
              Chọn tiện nghi <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tiện nghi (gõ không dấu vẫn được)..."
              className={inputCls}
            />

            {loading ? (
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
                {Array.from({ length: 12 }).map((_, index) => (
                  <div
                    key={index}
                    className="h-12 animate-pulse rounded-lg bg-slate-100"
                  />
                ))}
              </div>
            ) : loadError ? (
              <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                <span className="min-w-0 flex-1">{loadError}</span>
                {onReload && (
                  <button
                    type="button"
                    onClick={onReload}
                    className="rounded-full border border-red-300 px-3 py-1 text-xs font-semibold hover:bg-red-100"
                  >
                    Thử lại
                  </button>
                )}
              </div>
            ) : options.length === 0 ? (
              <p className="mt-3 text-sm italic text-slate-400">
                {isBulk
                  ? `Cả ${totalRooms} phòng đã có đủ tất cả tiện nghi.`
                  : "Tất cả tiện nghi đã được thêm cho phòng."}
              </p>
            ) : filteredOptions.length === 0 ? (
              <p className="mt-3 text-sm italic text-slate-400">
                Không tìm thấy tiện nghi phù hợp.
              </p>
            ) : (
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
                {filteredOptions.map((option) => {
                  const active = selected.some(
                    (item) => item.tn_ma === option.tn_ma,
                  );
                  const count = countOf(option.tn_ma);
                  const full = isBulk && count >= totalRooms;
                  const detailOpen = detail?.tnMa === option.tn_ma;
                  return (
                    <div
                      key={option.tn_ma}
                      className={`flex min-w-0 flex-wrap items-start gap-2 rounded-lg border px-3 py-2 text-left text-sm transition ${
                        full
                          ? detailOpen
                            ? "border-emerald-300 bg-emerald-50/60"
                            : "border-slate-200 bg-slate-50 text-slate-400"
                          : active
                            ? "border-blue-500 bg-blue-50 font-medium text-blue-700"
                            : "border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50/60"
                      }`}
                    >
                      <button
                        type="button"
                        aria-pressed={active}
                        title={
                          full
                            ? `${totalRooms}/${totalRooms} phòng đã có tiện nghi này`
                            : option.tn_ten
                        }
                        disabled={full}
                        onClick={() => toggleAmenity(option)}
                        className="flex min-w-0 flex-1 items-start gap-2 text-left disabled:cursor-not-allowed"
                      >
                        <span className="material-symbols-outlined shrink-0 text-[20px]">
                          {iconForTienNghi(option.tn_ten)}
                        </span>
                        <span className="min-w-0 whitespace-normal break-words leading-snug">
                          {option.tn_ten}
                        </span>
                      </button>
                      <span
                        className={`material-symbols-outlined mt-0.5 shrink-0 text-[18px] ${
                          full
                            ? "text-emerald-500"
                            : active
                              ? "text-blue-600"
                              : "text-slate-300"
                        }`}
                      >
                        {full || active ? "check_circle" : "add_circle"}
                      </span>

                      {isBulk && (
                        <span className="basis-full pl-7">
                          <button
                            type="button"
                            data-tn-badge={option.tn_ma}
                            onClick={(event) =>
                              handleBadgeClick(event, option.tn_ma)
                            }
                            title="Xem phòng đã có / chưa có"
                            aria-expanded={detailOpen}
                            className={`w-fit rounded-full px-1.5 py-0.5 text-[10px] font-semibold transition ${
                              full
                                ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                                : count === 0
                                  ? "bg-slate-100 text-slate-500 hover:bg-slate-200"
                                  : "bg-amber-100 text-amber-700 hover:bg-amber-200"
                            }`}
                          >
                            {count === 0
                              ? "Chưa phòng nào có"
                              : full
                                ? `Đủ ${totalRooms}/${totalRooms}`
                                : `${count}/${totalRooms} phòng`}
                          </button>
                        </span>
                      )}

                      {narrow && detailOpen && (
                        <div
                          ref={detailRef}
                          className="mt-1 basis-full rounded-lg border border-slate-200 bg-white p-2 text-slate-700"
                        >
                          {renderRoomDetail(option.tn_ma)}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {selected.length > 0 && (
          <div>
            <label className={labelCls}>Đã chọn ({selected.length})</label>
            <div className="space-y-3">
              {selected.map((item) => {
                const count = countOf(item.tn_ma);
                const missing = isBulk ? totalRooms - count : 0;
                return (
                  <div
                    key={item.tn_ma}
                    className="rounded-xl border border-slate-200 bg-white p-3"
                  >
                    <div className="mb-2 flex items-start justify-between gap-2 border-b border-slate-100 pb-2">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="material-symbols-outlined shrink-0 text-[20px] text-blue-600">
                          {iconForTienNghi(item.tn_ten)}
                        </span>
                        <span className="min-w-0 whitespace-normal break-words text-sm font-semibold text-slate-800">
                          {item.tn_ten}
                        </span>
                        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
                          {item.images.length}/{MAX_IMAGES_PER_AMENITY} ảnh
                        </span>
                        {isBulk && missing > 0 && (
                          <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                            Còn thiếu ở {missing}/{totalRooms} phòng
                          </span>
                        )}
                      </div>

                      {!preset && (
                        <button
                          type="button"
                          onClick={() => toggleAmenity(item)}
                          className="shrink-0 text-xs font-medium text-red-500 hover:underline"
                        >
                          Bỏ chọn
                        </button>
                      )}
                    </div>

                    {item.images.length > 0 && (
                      <div className="mb-2 space-y-2">
                        {item.images.map((image, imageIndex) => (
                          <div
                            key={image.key}
                            className="flex flex-col gap-2 rounded-lg border border-slate-200 p-2 sm:flex-row sm:items-center"
                          >
                            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200">
                              <img
                                src={image.preview}
                                alt="preview"
                                className="h-full w-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  handleRemoveImage(item.tn_ma, image.key)
                                }
                                title="Xóa ảnh này"
                                className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white shadow-sm hover:bg-red-600"
                              >
                                <span className="material-symbols-outlined text-[14px]">
                                  close
                                </span>
                              </button>
                            </div>

                            <div className="flex min-w-0 flex-1 flex-col gap-2">
                              <input
                                type="text"
                                placeholder="Nhập mô tả cho ảnh này..."
                                className={inputCls}
                                value={image.mota}
                                onChange={(e) =>
                                  handleMota(
                                    item.tn_ma,
                                    image.key,
                                    e.target.value,
                                  )
                                }
                              />
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                <label className="flex cursor-pointer items-center gap-2">
                                  <input
                                    type="radio"
                                    name={`main-image-${item.tn_ma}`}
                                    checked={image.isMain}
                                    onChange={() =>
                                      handleSetMain(item.tn_ma, image.key)
                                    }
                                    className="h-4 w-4 accent-blue-500"
                                  />
                                  <span
                                    className={`text-sm ${image.isMain ? "font-semibold text-blue-600" : "text-slate-600"}`}
                                  >
                                    Ảnh chính
                                  </span>
                                </label>
                                <span className="text-xs text-slate-400">
                                  #{imageIndex + 1}
                                </span>
                                <div className="ml-auto flex items-center rounded-md border border-slate-200 bg-slate-50">
                                  <button
                                    type="button"
                                    disabled={imageIndex === 0}
                                    onClick={() =>
                                      handleMoveFileImage(
                                        item.tn_ma,
                                        image.key,
                                        "top",
                                      )
                                    }
                                    aria-label="Đưa ảnh lên đầu"
                                    title="Đưa ảnh lên đầu"
                                    className="p-1 text-slate-500 hover:text-blue-600 disabled:opacity-30"
                                  >
                                    <span className="material-symbols-outlined text-[18px]">
                                      vertical_align_top
                                    </span>
                                  </button>
                                  <div className="h-4 w-px bg-slate-300" />
                                  <button
                                    type="button"
                                    disabled={imageIndex === 0}
                                    onClick={() =>
                                      handleMoveFileImage(
                                        item.tn_ma,
                                        image.key,
                                        "up",
                                      )
                                    }
                                    aria-label="Đưa ảnh lên"
                                    title="Đưa ảnh lên"
                                    className="p-1 text-slate-500 hover:text-blue-600 disabled:opacity-30"
                                  >
                                    <span className="material-symbols-outlined text-[18px]">
                                      arrow_upward
                                    </span>
                                  </button>
                                  <div className="h-4 w-px bg-slate-300" />
                                  <button
                                    type="button"
                                    disabled={
                                      imageIndex === item.images.length - 1
                                    }
                                    onClick={() =>
                                      handleMoveFileImage(
                                        item.tn_ma,
                                        image.key,
                                        "down",
                                      )
                                    }
                                    aria-label="Đưa ảnh xuống"
                                    title="Đưa ảnh xuống"
                                    className="p-1 text-slate-500 hover:text-blue-600 disabled:opacity-30"
                                  >
                                    <span className="material-symbols-outlined text-[18px]">
                                      arrow_downward
                                    </span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <label
                      className={`inline-flex items-center gap-2 rounded-lg border-2 border-dashed px-3 py-2 text-sm font-medium transition ${
                        item.images.length >= MAX_IMAGES_PER_AMENITY
                          ? "cursor-not-allowed border-slate-200 text-slate-400"
                          : "cursor-pointer border-slate-300 text-slate-600 hover:border-blue-500 hover:bg-blue-50"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        add_photo_alternate
                      </span>
                      Thêm ảnh
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        disabled={
                          item.images.length >= MAX_IMAGES_PER_AMENITY
                        }
                        onChange={(e) => handleFiles(item.tn_ma, e)}
                      />
                    </label>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {!narrow &&
          detail &&
          createPortal(
            <div
              ref={detailRef}
              role="dialog"
              aria-label="Phòng đã có và chưa có tiện nghi"
              style={{
                position: "fixed",
                left: detail.left,
                top: detail.top,
                width: detail.width,
                maxHeight: detail.maxH,
                transform: detail.below ? undefined : "translateY(-100%)",
              }}
              className="z-[80] overflow-y-auto rounded-xl border border-slate-200 bg-white p-3 shadow-2xl"
            >
              {renderRoomDetail(detail.tnMa)}
            </div>,
            document.body,
          )}
      </div>
    </Modal>
  );
};

export default TienNghiPickerModal;
