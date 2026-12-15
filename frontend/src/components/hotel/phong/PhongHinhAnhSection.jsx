import { useEffect, useMemo, useRef, useState } from "react";
import { hinhAnhPhongService } from "../../../services/khachsan/hinhAnhPhongService";
import { useConfirm } from "../../../contexts/ConfirmContext";
import { moTaPhong } from "../../../utils/nhanPhong";
import ImageThumb from "../../common/ImageThumb";
import {
  Modal,
  inputCls,
  labelCls,
  primaryBtnCls,
  ghostBtnCls,
  sectionTitleCls,
} from "./phongShared";

const MAX_IMAGES = 20;
const MAX_FILES_PER_UPLOAD = 10;
const MAX_MOTA = 255;

const iconBtnCls =
  "inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-blue-400 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40";

/** Nút nhỏ trong thẻ ảnh, có nhãn cho trình đọc màn hình. */
const CardButton = ({ label, onClick, disabled, danger = false, children }) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    onClick={onClick}
    disabled={disabled}
    className={`${iconBtnCls} ${danger ? "hover:border-red-400 hover:text-red-600" : ""}`}
  >
    <span className="material-symbols-outlined text-[18px]">{children}</span>
  </button>
);

/**
 * Thư viện ảnh phòng độc lập (UC-KS-PHONG-04).
 *
 * - Phòng đã tạo: đọc/ghi qua `/api/hinh-anh-phong`.
 * - Đang tạo phòng: ảnh được upload tạm rồi giữ trong `draftImages`; trang cha
 *   gửi kèm `images` khi `POST /api/phong`.
 * - Phòng vật lý chỉ xem (kế thừa ảnh của phòng đại diện).
 */
const PhongHinhAnhSection = ({
  phong,
  isCreating,
  isReadOnly,
  shareNote = "",
  data,
  loading,
  error = "",
  reload,
  draftImages,
  setDraftImages,
  showToast,
  reloadPhong,
}) => {
  const confirm = useConfirm();
  const locked = !phong && !isCreating;
  const editable = !locked && !isReadOnly;

  const images = useMemo(
    () => (isCreating ? draftImages : data || []),
    [isCreating, draftImages, data],
  );

  const [addOpen, setAddOpen] = useState(false);
  const [files, setFiles] = useState([]);
  // Người dùng đã tự chọn ảnh chính bằng radio chưa? Nếu chưa, ảnh chính mặc
  // định bám theo ảnh #1 khi sắp xếp lại trong hộp thoại thêm ảnh.
  const [mainTouched, setMainTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(null);
  const [editMota, setEditMota] = useState("");
  const [dragFrom, setDragFrom] = useState(null);
  const [dragOver, setDragOver] = useState(null);
  // Kéo-thả ngay trong hộp thoại thêm ảnh (file chưa lưu).
  const [fileDragFrom, setFileDragFrom] = useState(null);
  const [fileDragOver, setFileDragOver] = useState(null);
  // Thứ tự hiển thị tạm thời (optimistic) trong lúc chờ server trả danh sách mới.
  const [orderOverride, setOrderOverride] = useState(null);

  const dragRef = useRef({ from: null, over: null });
  const fileDragRef = useRef({ from: null, over: null });

  const filesRef = useRef(files);

  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  useEffect(
    () => () => filesRef.current.forEach((item) => URL.revokeObjectURL(item.preview)),
    [],
  );

  const resetFiles = () => {
    filesRef.current.forEach((item) => URL.revokeObjectURL(item.preview));
    setFiles([]);
    setMainTouched(false);
  };

  const openAdd = () => {
    resetFiles();
    setAddOpen(true);
  };

  const closeAdd = () => {
    resetFiles();
    setAddOpen(false);
  };

  const handleFilesChange = (event) => {
    const picked = Array.from(event.target.files || []);
    event.target.value = null;
    if (!picked.length) return;

    const remainTotal = MAX_IMAGES - images.length - files.length;
    const remainBatch = MAX_FILES_PER_UPLOAD - files.length;
    const accepted = picked.slice(0, Math.max(0, Math.min(remainTotal, remainBatch)));

    if (accepted.length < picked.length) {
      showToast(
        `Chỉ nhận thêm ${accepted.length} ảnh (tối đa ${MAX_IMAGES} ảnh/phòng, ${MAX_FILES_PER_UPLOAD} ảnh/lần)`,
        "error",
      );
    }
    if (!accepted.length) return;

    setFiles((prev) => [
      ...prev,
      ...accepted.map((file, index) => ({
        file,
        preview: URL.createObjectURL(file),
        mota: "",
        isMain: prev.length === 0 && index === 0 && !images.some((img) => img.haphong_anhchinh),
      })),
    ]);
  };

  const handleRemoveFile = (index) => {
    URL.revokeObjectURL(files[index].preview);
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleFileMota = (index, value) =>
    setFiles((prev) => prev.map((item, i) => (i === index ? { ...item, mota: value } : item)));

  const handleFileMain = (index) => {
    setMainTouched(true);
    setFiles((prev) => prev.map((item, i) => ({ ...item, isMain: i === index })));
  };

  const uploadDraftFile = async (file) => {
    const formData = new FormData();
    formData.append("image", file);
    const uploaded = await hinhAnhPhongService.upload(formData);
    return uploaded.url;
  };

  const handleAdd = async () => {
    if (!files.length) return showToast("Vui lòng chọn ít nhất một ảnh", "error");
    if (images.length + files.length > MAX_IMAGES) {
      return showToast(`Mỗi phòng chỉ được tối đa ${MAX_IMAGES} ảnh`, "error");
    }

    setSaving(true);
    try {
      if (isCreating) {
        const uploaded = [];
        for (const item of files) {
          uploaded.push({
            link: await uploadDraftFile(item.file),
            mota: item.mota.trim() || null,
            isMain: item.isMain,
          });
        }

        setDraftImages((prev) => {
          const requestedMain = uploaded.findIndex((item) => item.isMain);
          const base =
            requestedMain >= 0
              ? prev.map((item) => ({ ...item, haphong_anhchinh: false }))
              : prev;
          let hasMain = base.some((item) => item.haphong_anhchinh);
          const startOrder = base.length;

          const next = uploaded.map((item, index) => {
            const isMain =
              requestedMain >= 0 ? index === requestedMain : !hasMain && index === 0;
            if (isMain) hasMain = true;
            return {
              haphong_ma: `draft-${Date.now()}-${index}`,
              haphong_link: item.link,
              haphong_mota: item.mota,
              haphong_anhchinh: isMain,
              haphong_sothutu: startOrder + index,
            };
          });
          return [...base, ...next];
        });

        showToast("Đã thêm ảnh nháp!");
      } else {
        const formData = new FormData();
        formData.append("phong_ma", phong.phong_ma);
        files.forEach((item) => formData.append("images", item.file));
        formData.append(
          "metadata",
          JSON.stringify(files.map((item) => ({ mota: item.mota, anhchinh: item.isMain }))),
        );

        await hinhAnhPhongService.add(formData);
        showToast("Thêm ảnh phòng thành công!");
        await reload();
        if (reloadPhong) await reloadPhong();
      }

      closeAdd();
    } catch (error) {
      showToast(error.response?.data?.message || "Lỗi khi thêm ảnh phòng", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleSetMain = async (image) => {
    if (!editable) return;

    if (isCreating) {
      setDraftImages((prev) =>
        prev.map((item) => ({
          ...item,
          haphong_anhchinh: item.haphong_ma === image.haphong_ma,
        })),
      );
      return;
    }

    try {
      await hinhAnhPhongService.update(image.haphong_ma, { haphong_anhchinh: true });
      showToast("Đã đặt ảnh chính!");
      await reload();
      if (reloadPhong) await reloadPhong();
    } catch (error) {
      showToast(error.response?.data?.message || "Lỗi khi đặt ảnh chính", "error");
    }
  };

  const applyOrder = async (nextImages) => {
    setOrderOverride(nextImages.map((item) => item.haphong_ma));

    if (isCreating) {
      // Cùng quy ước với phòng đã tạo: ảnh đứng đầu là ảnh chính.
      setDraftImages(
        nextImages.map((item, index) => ({
          ...item,
          haphong_sothutu: index,
          haphong_anhchinh: index === 0,
        })),
      );
      return;
    }

    try {
      await hinhAnhPhongService.updateOrder({
        phongMa: phong.phong_ma,
        items: nextImages.map((item, index) => ({
          haphong_ma: item.haphong_ma,
          haphong_sothutu: index,
        })),
      });

      // Ảnh đứng đầu danh sách trở thành ảnh chính (ảnh bìa, hiện đầu gallery).
      const first = nextImages[0];
      if (first && !first.haphong_anhchinh) {
        await hinhAnhPhongService.update(first.haphong_ma, { haphong_anhchinh: true });
      }

      showToast("Đã cập nhật thứ tự ảnh!");
      await reload();
      if (reloadPhong) await reloadPhong();
    } catch (error) {
      setOrderOverride(null);
      showToast(error.response?.data?.message || "Lỗi khi sắp xếp ảnh", "error");
      await reload();
    }
  };

  const moveImage = (from, to) => {
    const current = orderedImages;
    if (to < 0 || to >= current.length || from === to) return;
    const next = [...current];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    applyOrder(next);
  };

  const setDrag = (next) => {
    dragRef.current = next;
    setDragFrom(next.from);
    setDragOver(next.over);
  };

  const startDrag = (event, index) => {
    if (!editable) return;
    event.preventDefault();
    event.stopPropagation();
    // Giữ pointer để mọi pointermove/up đều quay về nút kéo này, kể cả khi con
    // trỏ đã ra khỏi thẻ ảnh.
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      // Trình duyệt cũ / pointer không còn active: vẫn cho kéo trong khối ảnh.
    }
    setDrag({ from: index, over: index });
  };

  // Kéo-thả bằng Pointer Events: chạy được cả chuột và cảm ứng, không phụ thuộc
  // HTML5 drag-and-drop (ảnh `<img>` hay bị trình duyệt giành mất thao tác kéo).
  const handleImageDragMove = (event) => {
    if (dragRef.current.from == null) return;
    event.preventDefault();

    const element = document.elementFromPoint(event.clientX, event.clientY);
    const card = element?.closest?.("[data-image-index]");
    if (!card) return;
    const index = Number(card.dataset.imageIndex);
    if (Number.isNaN(index) || index === dragRef.current.over) return;
    setDrag({ from: dragRef.current.from, over: index });
  };

  const handleImageDragEnd = () => {
    const { from, over } = dragRef.current;
    if (from == null) return;
    setDrag({ from: null, over: null });
    if (over == null || from === over) return;
    moveImage(from, over);
  };

  // Đổi thứ tự ngay trong hộp thoại "Thêm ảnh": file chưa lưu vẫn sắp xếp được
  // trước khi bấm Lưu ảnh, thứ tự này trở thành `haphong_sothutu`.
  const moveFile = (from, to) => {
    if (to < 0 || to >= filesRef.current.length || from === to) return;
    setFiles((prev) => {
      if (from >= prev.length || to >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      // Chưa tự chọn ảnh chính: ảnh #1 luôn là ảnh chính sau khi sắp xếp, để
      // lưới ảnh và gallery đầu trang không lệch nhau.
      if (mainTouched) return next;
      return next.map((item, index) => ({ ...item, isMain: index === 0 }));
    });
  };

  const setFileDrag = (next) => {
    fileDragRef.current = next;
    setFileDragFrom(next.from);
    setFileDragOver(next.over);
  };

  const startFileDrag = (event, index) => {
    event.preventDefault();
    event.stopPropagation();
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      // Không giữ được pointer: vẫn kéo được trong phạm vi hộp thoại.
    }
    setFileDrag({ from: index, over: index });
  };

  const handleFileDragMove = (event) => {
    if (fileDragRef.current.from == null) return;
    event.preventDefault();

    const element = document.elementFromPoint(event.clientX, event.clientY);
    const row = element?.closest?.("[data-file-index]");
    if (!row) return;
    const index = Number(row.dataset.fileIndex);
    if (Number.isNaN(index) || index === fileDragRef.current.over) return;
    setFileDrag({ from: fileDragRef.current.from, over: index });
  };

  const handleFileDragEnd = () => {
    const { from, over } = fileDragRef.current;
    if (from == null) return;
    setFileDrag({ from: null, over: null });
    if (over == null || from === over) return;
    moveFile(from, over);
  };

  // Một cặp handler chung cho cả lưới ảnh và danh sách file trong hộp thoại.
  const handlePointerMove = (event) => {
    if (dragRef.current.from != null) handleImageDragMove(event);
    else if (fileDragRef.current.from != null) handleFileDragMove(event);
  };

  const handlePointerUp = () => {
    if (dragRef.current.from != null) handleImageDragEnd();
    else if (fileDragRef.current.from != null) handleFileDragEnd();
  };

  const handleRemove = async (image) => {
    if (!editable) return;
    if (
      !(await confirm("Bạn có chắc chắn muốn xoá ảnh này khỏi phòng?", {
        title: "Xác nhận xoá ảnh",
        confirmText: "Xoá",
        danger: true,
      }))
    )
      return;

    if (isCreating) {
      setDraftImages((prev) => prev.filter((item) => item.haphong_ma !== image.haphong_ma));
      showToast("Đã xoá ảnh nháp!");
      return;
    }

    try {
      await hinhAnhPhongService.remove(image.haphong_ma);
      showToast("Đã xoá ảnh phòng!");
      await reload();
      if (reloadPhong) await reloadPhong();
    } catch (error) {
      showToast(error.response?.data?.message || "Lỗi khi xoá ảnh", "error");
    }
  };

  const openEdit = (image) => {
    setEditing(image);
    setEditMota(image.haphong_mota || "");
  };

  const closeEdit = () => {
    setEditing(null);
    setEditMota("");
  };

  const handleSaveEdit = async () => {
    if (!editing) return;
    const mota = editMota.trim() || null;

    if (isCreating) {
      setDraftImages((prev) =>
        prev.map((item) =>
          item.haphong_ma === editing.haphong_ma ? { ...item, haphong_mota: mota } : item,
        ),
      );
      showToast("Đã cập nhật mô tả ảnh!");
      closeEdit();
      return;
    }

    try {
      await hinhAnhPhongService.update(editing.haphong_ma, { haphong_mota: mota });
      showToast("Đã cập nhật mô tả ảnh!");
      await reload();
      if (reloadPhong) await reloadPhong();
      closeEdit();
    } catch (error) {
      showToast(error.response?.data?.message || "Lỗi khi cập nhật ảnh", "error");
    }
  };

  const sortedImages = [...images].sort(
    (a, b) =>
      (a.haphong_sothutu ?? 0) - (b.haphong_sothutu ?? 0) ||
      String(a.haphong_ma || "").localeCompare(String(b.haphong_ma || "")),
  );

  // Thứ tự tạm thời trong lúc chờ server: giữ nguyên thứ tự người dùng vừa thả,
  // tự hết hiệu lực khi dữ liệu mới của server đã khớp.
  const orderMatched =
    !!orderOverride &&
    sortedImages.length === orderOverride.length &&
    sortedImages.every((item, index) => item.haphong_ma === orderOverride[index]);

  const orderedImages =
    !orderOverride || orderMatched
      ? sortedImages
      : (() => {
          const position = new Map(orderOverride.map((id, index) => [id, index]));
          return [...sortedImages].sort(
            (a, b) =>
              (position.get(a.haphong_ma) ?? Number.MAX_SAFE_INTEGER) -
              (position.get(b.haphong_ma) ?? Number.MAX_SAFE_INTEGER),
          );
        })();

  return (
    <section
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h2 className={sectionTitleCls}>Thư viện ảnh phòng</h2>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
            {images.length}/{MAX_IMAGES} ảnh
          </span>
        </div>

        {editable && (
          <button
            type="button"
            onClick={openAdd}
            className="flex items-center gap-1 rounded-lg border border-blue-500 px-3 py-1.5 text-sm font-medium text-blue-600 transition hover:bg-blue-50"
          >
            <span className="material-symbols-outlined text-[18px]">add_photo_alternate</span>
            Thêm ảnh
          </button>
        )}
      </div>

      {editable && orderedImages.length > 1 && (
        <p className="mb-3 flex items-start gap-1.5 text-xs text-slate-500">
          <span className="material-symbols-outlined text-[16px] text-slate-400">
            drag_indicator
          </span>
          <span>
            Giữ nút <span className="font-medium text-slate-700">kéo</span> ở góc ảnh rồi thả lên ảnh
            khác (hoặc dùng nút ←/→) để đổi thứ tự. Ảnh đứng đầu trở thành ảnh chính và hiện đầu
            gallery.
          </span>
        </p>
      )}

      {editable && shareNote && (
        <p className="mb-3 flex items-start gap-1.5 rounded-sm border border-dashed border-blue-300 bg-blue-50 px-3 py-2 text-xs text-blue-700">
          <span className="material-symbols-outlined text-[16px]">info</span>
          <span className="min-w-0">{shareNote}</span>
        </p>
      )}

      {locked ? (
        <div className="flex items-center gap-3 rounded-sm border border-dashed border-blue-500/40 bg-blue-50 px-4 py-5 text-sm text-slate-600">
          <span className="material-symbols-outlined text-blue-600">lock</span>
          Tạo phòng xong, bạn sẽ thêm ảnh phòng tại đây.
        </div>
      ) : isReadOnly ? (
        <div className="flex items-center gap-3 rounded-sm border border-dashed border-amber-400/60 bg-amber-50 px-4 py-5 text-sm text-amber-700">
          <span className="material-symbols-outlined">info</span>
          Phòng vật lý kế thừa ảnh của phòng đại diện; muốn đổi ảnh hãy mở phòng đại diện.
        </div>
      ) : error ? (
        <div className="flex flex-wrap items-center gap-3 rounded-sm border border-dashed border-red-300 bg-red-50 px-4 py-5 text-sm text-red-700">
          <span className="material-symbols-outlined">error</span>
          <span className="min-w-0 flex-1">{error}</span>
          <button
            type="button"
            onClick={reload}
            className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 transition hover:bg-red-100"
          >
            Thử lại
          </button>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {[0, 1, 2].map((key) => (
            <div key={key} className="aspect-[4/3] animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : orderedImages.length === 0 ? (
        <p className="text-sm italic text-slate-400">
          {isCreating
            ? "Chưa có ảnh nháp nào. Bấm Thêm ảnh để chọn ảnh phòng."
            : "Phòng này chưa có ảnh riêng. Bấm Thêm ảnh để tải lên."}
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 4xl:grid-cols-6">
          {orderedImages.map((image, index) => (
            <article
              key={image.haphong_ma}
              data-image-index={index}
              draggable={false}
              onDragStart={(event) => event.preventDefault()}
              className={`group relative overflow-hidden rounded-xl border bg-white shadow-sm transition ${
                dragOver === index && dragFrom != null
                  ? "border-blue-500 ring-2 ring-blue-200"
                  : "border-slate-200"
              } ${dragFrom === index ? "opacity-60" : ""}`}
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                <ImageThumb
                  src={image.haphong_link}
                  name={image.haphong_mota || "Ảnh phòng"}
                  alt={image.haphong_mota || "Ảnh phòng"}
                  className="h-full w-full"
                  imgClassName="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  textClassName="text-sm"
                />
                {image.haphong_anhchinh && (
                  <span className="absolute left-1.5 top-1.5 z-10 rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-900 shadow-sm">
                    Ảnh chính
                  </span>
                )}
                <span className="absolute right-1.5 top-1.5 z-10 rounded bg-black/50 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  #{index + 1}
                </span>
                {editable && (
                  <button
                    type="button"
                    aria-label="Giữ và kéo để đổi thứ tự ảnh"
                    title="Giữ và kéo để đổi thứ tự ảnh"
                    onPointerDown={(event) => startDrag(event, index)}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    className="absolute bottom-1.5 left-1.5 z-10 flex h-8 w-8 cursor-grab touch-none items-center justify-center rounded-full bg-black/55 text-white shadow-sm transition hover:bg-blue-600 active:cursor-grabbing"
                  >
                    <span className="material-symbols-outlined text-[18px]">drag_indicator</span>
                  </button>
                )}
              </div>

              <div className="space-y-2 p-2">
                <p
                  className="line-clamp-2 min-h-[2.25rem] text-xs text-slate-600"
                  title={image.haphong_mota || ""}
                >
                  {image.haphong_mota || (
                    <span className="italic text-slate-400">Chưa có mô tả</span>
                  )}
                </p>

                {editable && (
                  <div className="flex flex-wrap items-center gap-1">
                    <CardButton
                      label="Đặt làm ảnh chính"
                      onClick={() => handleSetMain(image)}
                      disabled={image.haphong_anhchinh}
                    >
                      star
                    </CardButton>
                    <CardButton
                      label="Đưa lên đầu"
                      onClick={() => moveImage(index, 0)}
                      disabled={index === 0}
                    >
                      vertical_align_top
                    </CardButton>
                    <CardButton
                      label="Di chuyển sang trái"
                      onClick={() => moveImage(index, index - 1)}
                      disabled={index === 0}
                    >
                      chevron_left
                    </CardButton>
                    <CardButton
                      label="Di chuyển sang phải"
                      onClick={() => moveImage(index, index + 1)}
                      disabled={index === orderedImages.length - 1}
                    >
                      chevron_right
                    </CardButton>
                    <CardButton label="Sửa mô tả" onClick={() => openEdit(image)}>
                      edit
                    </CardButton>
                    <CardButton label="Xoá ảnh" onClick={() => handleRemove(image)} danger>
                      delete
                    </CardButton>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        isOpen={addOpen}
        onClose={closeAdd}
        title="Thêm ảnh phòng"
        subtitle={moTaPhong(phong)}
        maxWidth="max-w-2xl"
        footer={
          <>
            <button type="button" onClick={closeAdd} className={ghostBtnCls}>
              Hủy
            </button>
            <button
              type="button"
              onClick={handleAdd}
              disabled={saving || !files.length}
              className={primaryBtnCls}
            >
              {saving ? "Đang lưu..." : isCreating ? "Lưu nháp" : "Lưu ảnh"}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className={labelCls}>Chọn ảnh</label>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-white py-3 text-sm font-medium text-slate-600 transition hover:border-blue-500 hover:bg-blue-50">
              <span className="material-symbols-outlined text-[20px]">add_photo_alternate</span>
              Thêm ảnh mới
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleFilesChange}
                className="hidden"
              />
            </label>
            <p className="mt-1 text-[11px] italic text-slate-400">
              Tối đa {MAX_FILES_PER_UPLOAD} ảnh/lần, 5MB/ảnh, chỉ nhận JPEG/PNG/WebP.
            </p>
            <p className="mt-1 flex items-start gap-1 text-[11px] text-slate-500">
              <span className="material-symbols-outlined text-[14px] text-slate-400">
                drag_indicator
              </span>
              <span>
                Giữ nút kéo ở ảnh (hoặc dùng nút ↑/↓) để sắp xếp thứ tự ngay khi thêm; ảnh{" "}
                <span className="font-semibold text-slate-700">#1</span> hiện đầu thư viện.
              </span>
            </p>
          </div>

          {files.length > 0 && (
            <div className="max-h-[45dvh] space-y-3 overflow-y-auto pr-1">
              {files.map((item, index) => (
                <div
                  key={`${item.file.name}-${index}`}
                  data-file-index={index}
                  className={`flex gap-3 rounded-lg border bg-white p-3 transition ${
                    fileDragOver === index && fileDragFrom != null
                      ? "border-blue-500 ring-2 ring-blue-200"
                      : "border-slate-200"
                  } ${fileDragFrom === index ? "opacity-60" : ""}`}
                >
                  <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-slate-200">
                    <img
                      src={item.preview}
                      alt=""
                      draggable={false}
                      onDragStart={(event) => event.preventDefault()}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute left-1 top-1 rounded bg-black/55 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      #{index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveFile(index)}
                      title="Xoá ảnh này"
                      aria-label="Xoá ảnh này"
                      className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white shadow-sm hover:bg-red-600"
                    >
                      <span className="material-symbols-outlined text-[14px]">close</span>
                    </button>
                    <button
                      type="button"
                      aria-label="Giữ và kéo để đổi thứ tự ảnh"
                      title="Giữ và kéo để đổi thứ tự ảnh"
                      onPointerDown={(event) => startFileDrag(event, index)}
                      className="absolute bottom-1 left-1 z-10 flex h-7 w-7 cursor-grab touch-none items-center justify-center rounded-full bg-black/55 text-white shadow-sm transition hover:bg-blue-600 active:cursor-grabbing"
                    >
                      <span className="material-symbols-outlined text-[16px]">drag_indicator</span>
                    </button>
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                    <input
                      type="text"
                      placeholder="Mô tả ảnh (không bắt buộc)"
                      className={inputCls}
                      maxLength={MAX_MOTA}
                      value={item.mota}
                      onChange={(event) => handleFileMota(index, event.target.value)}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="flex cursor-pointer items-center gap-2">
                        <input
                          type="radio"
                          name="mainRoomImage"
                          checked={item.isMain}
                          onChange={() => handleFileMain(index)}
                          className="h-4 w-4 accent-blue-500"
                        />
                        <span
                          className={`text-sm ${
                            item.isMain ? "font-semibold text-blue-600" : "text-slate-600"
                          }`}
                        >
                          Chọn làm ảnh chính
                        </span>
                      </label>

                      <div className="flex items-center gap-1">
                        <CardButton
                          label="Đưa lên đầu"
                          onClick={() => moveFile(index, 0)}
                          disabled={index === 0}
                        >
                          vertical_align_top
                        </CardButton>
                        <CardButton
                          label="Di chuyển lên"
                          onClick={() => moveFile(index, index - 1)}
                          disabled={index === 0}
                        >
                          arrow_upward
                        </CardButton>
                        <CardButton
                          label="Di chuyển xuống"
                          onClick={() => moveFile(index, index + 1)}
                          disabled={index === files.length - 1}
                        >
                          arrow_downward
                        </CardButton>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>

      <Modal
        isOpen={!!editing}
        onClose={closeEdit}
        title="Sửa mô tả ảnh"
        subtitle={moTaPhong(phong)}
        maxWidth="max-w-lg"
        footer={
          <>
            <button type="button" onClick={closeEdit} className={ghostBtnCls}>
              Hủy
            </button>
            <button type="button" onClick={handleSaveEdit} className={primaryBtnCls}>
              Lưu mô tả
            </button>
          </>
        }
      >
        <div>
          <label className={labelCls}>Mô tả ảnh</label>
          <textarea
            className={inputCls}
            rows={3}
            maxLength={MAX_MOTA}
            value={editMota}
            onChange={(event) => setEditMota(event.target.value)}
            placeholder="Ví dụ: Phòng view biển, ban công rộng..."
          />
          <p className="mt-1 text-right text-[11px] text-slate-400">
            {editMota.length}/{MAX_MOTA}
          </p>
        </div>
      </Modal>
    </section>
  );
};

export { MAX_IMAGES as MAX_ROOM_IMAGES };
export default PhongHinhAnhSection;
