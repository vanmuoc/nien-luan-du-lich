import { useState, useEffect, useMemo, useRef } from "react";
import { tienNghiPhongService } from "../../../services/khachsan/tienNghiPhongService";
import { tienNghiService } from "../../../services/san/tienNghiService";
import { phongService } from "../../../services/khachsan/phongService";
import { useConfirm } from "../../../contexts/ConfirmContext";
import {
  Modal,
  getImageUrl,
  iconForTienNghi,
  inputCls,
  labelCls,
  primaryBtnCls,
  outlineBtnCls,
  ghostBtnCls,
  sectionTitleCls,
} from "./phongShared";

const PhongTienNghiSection = ({
  phong,
  isCreating,
  isReadOnly,
  data,
  loading,
  reload,
  draftAmenities,
  setDraftAmenities,
  showToast,
  reloadPhong,
}) => {
  const confirm = useConfirm();
  const locked = !phong && !isCreating;

  const [options, setOptions] = useState([]);
  const [addOpen, setAddOpen] = useState(false);
  const [tnMa, setTnMa] = useState("");
  const [images, setImages] = useState([]);
  const [saving, setSaving] = useState(false);

  // ✅ State local để cập nhật UI ngay lập tức khi sắp xếp
  const [localGroups, setLocalGroups] = useState([]);
  const [isUpdatingOrder, setIsUpdatingOrder] = useState(false);

  const imagesRef = useRef(images);
  imagesRef.current = images;
  useEffect(
    () => () =>
      imagesRef.current.forEach((i) => URL.revokeObjectURL(i.preview)),
    [],
  );

  useEffect(() => {
    if (!addOpen || options.length > 0) return;
    tienNghiService
      .lookup()
      .then(setOptions)
      .catch((e) => console.error(e));
  }, [addOpen, options.length]);

  // Xây dựng cấu trúc groups từ data hoặc draft
  const groups = useMemo(() => {
    const map = new Map();
    if (isCreating) {
      draftAmenities.forEach((item, index) => {
        map.set(item.tn_ma, {
          tn_ma: item.tn_ma,
          tn_ten: item.tn_ten,
          tn_sothutu: index,
          images: item.images.map((img, idx) => ({
            pha_ma: `draft-${item.tn_ma}-${idx}`,
            pha_link: img.link,
            pha_mota: img.mota,
            pha_anhchinh: img.anhchinh,
            pha_sothutu: idx,
          })),
        });
      });
    } else {
      data.forEach((cur) => {
        if (!map.has(cur.tn_ma)) {
          map.set(cur.tn_ma, {
            tn_ma: cur.tn_ma,
            tn_ten: cur.tn_ten,
            tn_sothutu: cur.tn_sothutu || 0,
            images: [],
          });
        }
        map.get(cur.tn_ma).images.push(cur);
      });
    }
    return [...map.values()];
  }, [data, draftAmenities, isCreating]);

  // Đồng bộ localGroups khi dữ liệu gốc thay đổi
  useEffect(() => {
    setLocalGroups(groups);
  }, [groups]);

  // ✅ 1. XỬ LÝ SẮP XẾP THỨ TỰ TIỆN NGHI
  const handleMoveAmenity = async (index, direction) => {
    if (isUpdatingOrder) return;
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= localGroups.length) return;

    const newGroups = [...localGroups];
    const temp = newGroups[index];
    newGroups[index] = newGroups[targetIndex];
    newGroups[targetIndex] = temp;

    setLocalGroups(newGroups);

    if (isCreating) {
      // Cập nhật lại mảng draftAmenities theo thứ tự mới
      const newDrafts = newGroups.map((g) => ({
        tn_ma: g.tn_ma,
        tn_ten: g.tn_ten,
        images: g.images.map((img) => ({
          link: img.pha_link,
          mota: img.pha_mota,
          anhchinh: img.pha_anhchinh,
        })),
      }));
      setDraftAmenities(newDrafts);
      return;
    }

    setIsUpdatingOrder(true);
    const payload = newGroups.map((g, idx) => ({
      tn_ma: g.tn_ma,
      tn_sothutu: idx,
    }));

    try {
      await tienNghiPhongService.updateAmenityOrder({
        phongMa: phong.phong_ma,
        items: payload,
      });
      reload();
    } catch (e) {
      showToast("Lỗi khi sắp xếp tiện nghi", "error");
      setLocalGroups(groups); // Revert nếu lỗi
    } finally {
      setIsUpdatingOrder(false);
    }
  };

  // ✅ 2. XỬ LÝ SẮP XẾP THỨ TỰ HÌNH ẢNH
  const handleMoveImage = async (groupIndex, imgIndex, direction) => {
    if (isUpdatingOrder) return;
    const targetIndex = direction === "left" ? imgIndex - 1 : imgIndex + 1;
    const group = localGroups[groupIndex];
    if (targetIndex < 0 || targetIndex >= group.images.length) return;

    const newGroups = JSON.parse(JSON.stringify(localGroups));
    const newImages = newGroups[groupIndex].images;

    const temp = newImages[imgIndex];
    newImages[imgIndex] = newImages[targetIndex];
    newImages[targetIndex] = temp;

    // Logic: Nếu ảnh được đưa lên vị trí đầu tiên (index 0) -> Tự động làm ảnh chính
    newImages.forEach((img, idx) => {
      img.pha_sothutu = idx;
      if (targetIndex === 0 && idx === 0) {
        img.pha_anhchinh = true;
      } else if (targetIndex === 0 && idx !== 0) {
        img.pha_anhchinh = false;
      }
    });

    setLocalGroups(newGroups);

    if (isCreating) {
      const newDrafts = newGroups.map((g) => ({
        tn_ma: g.tn_ma,
        tn_ten: g.tn_ten,
        images: g.images.map((img) => ({
          link: img.pha_link,
          mota: img.pha_mota,
          anhchinh: img.pha_anhchinh,
        })),
      }));
      setDraftAmenities(newDrafts);
      return;
    }

    setIsUpdatingOrder(true);
    const payload = newImages.map((img) => ({
      pha_link: img.pha_link,
      pha_sothutu: img.pha_sothutu,
      pha_anhchinh: img.pha_anhchinh,
    }));

    try {
      await tienNghiPhongService.updateImageOrder({
        phongMa: phong.phong_ma,
        tnMa: group.tn_ma,
        items: payload,
      });
      reload();
      if (reloadPhong) reloadPhong(); // Cập nhật lại ảnh chính trên Card
    } catch (e) {
      showToast("Lỗi khi sắp xếp ảnh", "error");
      setLocalGroups(groups);
    } finally {
      setIsUpdatingOrder(false);
    }
  };

  const resetAddForm = () => {
    images.forEach((img) => URL.revokeObjectURL(img.preview));
    setImages([]);
    setTnMa("");
  };

  const openAdd = (preset = "") => {
    resetAddForm();
    setTnMa(preset);
    setAddOpen(true);
  };

  const closeAdd = () => {
    resetAddForm();
    setAddOpen(false);
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    const newImages = files.map((file, index) => ({
      file,
      preview: URL.createObjectURL(file),
      mota: "",
      isMain: images.length === 0 && index === 0,
    }));
    setImages((prev) => [...prev, ...newImages]);
    e.target.value = null;
  };

  const handleRemoveImage = (index) => {
    URL.revokeObjectURL(images[index].preview);
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSetMain = (index) =>
    setImages((prev) =>
      prev.map((img, i) => ({ ...img, isMain: i === index })),
    );

  const handleMota = (index, value) =>
    setImages((prev) =>
      prev.map((img, i) => (i === index ? { ...img, mota: value } : img)),
    );

  const handleAdd = async () => {
    if (!tnMa) return showToast("Vui lòng chọn tiện nghi gốc.", "error");

    setSaving(true);
    try {
      if (isCreating) {
        const uploadedImages = [];
        for (const img of images) {
          const fd = new FormData();
          fd.append("image", img.file);
          const uploaded = await phongService.uploadImage(fd);
          uploadedImages.push({
            link: uploaded.url,
            mota: img.mota,
            anhchinh: img.isMain,
          });
        }

        const tnTen = options.find((o) => o.tn_ma === tnMa)?.tn_ten || "";
        setDraftAmenities((prev) => {
          const existingIndex = prev.findIndex((i) => i.tn_ma === tnMa);
          if (existingIndex > -1) {
            const newArr = [...prev];
            newArr[existingIndex].images = [
              ...newArr[existingIndex].images,
              ...uploadedImages,
            ];
            return newArr;
          } else {
            return [
              ...prev,
              { tn_ma: tnMa, tn_ten: tnTen, images: uploadedImages },
            ];
          }
        });

        showToast("Đã thêm nháp tiện nghi!");
      } else {
        if (!phong?.phong_ma)
          return showToast("Lỗi: Không tìm thấy thông tin phòng.", "error");

        const fd = new FormData();
        fd.append("tn_ma", tnMa);
        fd.append("phong_ma", phong.phong_ma);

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
      }

      closeAdd();

      if (!isCreating) {
        reload();
        if (reloadPhong) reloadPhong();
      }
    } catch (e) {
      showToast(e.response?.data?.message || "Lỗi khi thêm", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveTienNghi = async (ma, ten) => {
    if (!(await confirm(`Bạn có chắc chắn muốn gỡ bỏ tiện nghi "${ten}" khỏi phòng?`, { title: "Xác nhận xoá", confirmText: "Xoá", danger: true }))) return;

    if (isCreating) {
      setDraftAmenities((prev) => prev.filter((item) => item.tn_ma !== ma));
      showToast("Đã gỡ tiện nghi nháp!");
      return;
    }

    try {
      await tienNghiPhongService.removeTienNghi(phong.phong_ma, ma);
      showToast("Đã gỡ tiện nghi!");
      reload();
      if (reloadPhong) reloadPhong();
    } catch (e) {
      showToast("Lỗi khi gỡ", "error");
    }
  };

  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <h2 className={sectionTitleCls}>Tiện nghi phòng</h2>
        {!locked && !isReadOnly && (
          <button
            type="button"
            onClick={() => openAdd()}
            className="flex items-center gap-1 rounded-lg border border-blue-500 px-3 py-1.5 text-sm font-medium text-blue-600 hover:bg-blue-50 transition"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            Thêm tiện nghi
          </button>
        )}
      </div>

      {locked ? (
        <div className="flex items-center gap-3 rounded-sm border border-dashed border-blue-500/40 bg-blue-50 px-4 py-5 text-sm text-slate-600">
          <span className="material-symbols-outlined text-blue-600">lock</span>
          Tạo phòng xong, bạn sẽ thêm tiện nghi và ảnh phòng tại đây.
        </div>
      ) : loading ? (
        <p className="text-sm text-slate-500">Đang tải tiện nghi...</p>
      ) : localGroups.length === 0 ? (
        <p className="text-sm italic text-slate-400">
          {isCreating
            ? "Chưa có tiện nghi nháp nào. Bấm Thêm tiện nghi để cấu hình."
            : "Phòng này chưa có tiện nghi nào."}
        </p>
      ) : (
        <div className="space-y-6">
          {localGroups.map((g, gIndex) => (
            <div
              key={g.tn_ma}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[24px] text-blue-600">
                    {iconForTienNghi(g.tn_ten)}
                  </span>
                  <h3 className="text-lg font-bold text-slate-800">
                    {g.tn_ten}
                  </h3>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
                    {g.images.length} ảnh
                  </span>
                </div>

                {!isReadOnly && (
                  <div className="flex items-center gap-3">
                    {/* ✅ NÚT SẮP XẾP TIỆN NGHI (LÊN/XUỐNG) */}
                    <div className="flex items-center bg-slate-100 rounded-md border border-slate-200">
                      <button
                        type="button"
                        disabled={gIndex === 0 || isUpdatingOrder}
                        onClick={() => handleMoveAmenity(gIndex, "up")}
                        className="p-1 text-slate-500 hover:text-blue-600 disabled:opacity-30 transition-colors"
                        title="Di chuyển lên"
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          arrow_upward
                        </span>
                      </button>
                      <div className="w-px h-4 bg-slate-300"></div>
                      <button
                        type="button"
                        disabled={
                          gIndex === localGroups.length - 1 || isUpdatingOrder
                        }
                        onClick={() => handleMoveAmenity(gIndex, "down")}
                        className="p-1 text-slate-500 hover:text-blue-600 disabled:opacity-30 transition-colors"
                        title="Di chuyển xuống"
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          arrow_downward
                        </span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => openAdd(g.tn_ma)}
                      className="text-sm font-medium text-blue-600 hover:underline"
                    >
                      + Thêm ảnh
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveTienNghi(g.tn_ma, g.tn_ten)}
                      className="text-sm font-medium text-red-500 hover:underline"
                    >
                      Gỡ bỏ
                    </button>
                  </div>
                )}
              </div>

              <div className="flex gap-4 overflow-x-auto pb-2">
                {g.images.map((img, imgIndex) => (
                  <div
                    key={img.pha_ma}
                    className="w-32 shrink-0 space-y-1 relative group"
                  >
                    <div className="relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                      {img.pha_link ? (
                        <img
                          src={getImageUrl(img.pha_link)}
                          alt={img.pha_mota || g.tn_ten}
                          className="h-full w-full object-cover transition hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-400">
                          <span className="material-symbols-outlined">
                            image
                          </span>
                        </div>
                      )}
                      {img.pha_anhchinh && (
                        <span className="absolute left-1 top-1 rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-900 shadow-sm z-10">
                          Chính
                        </span>
                      )}

                      {/* ✅ NÚT SẮP XẾP ẢNH (TRÁI/PHẢI) - Hiện khi hover */}
                      {!isReadOnly && g.images.length > 1 && (
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-between px-1 z-20">
                          <button
                            type="button"
                            disabled={imgIndex === 0 || isUpdatingOrder}
                            onClick={() =>
                              handleMoveImage(gIndex, imgIndex, "left")
                            }
                            className="p-1 bg-white/90 rounded-full text-slate-700 hover:bg-white disabled:opacity-0 transition-all"
                            title="Di chuyển sang trái"
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              chevron_left
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={
                              imgIndex === g.images.length - 1 ||
                              isUpdatingOrder
                            }
                            onClick={() =>
                              handleMoveImage(gIndex, imgIndex, "right")
                            }
                            className="p-1 bg-white/90 rounded-full text-slate-700 hover:bg-white disabled:opacity-0 transition-all"
                            title="Di chuyển sang phải"
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              chevron_right
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                    {img.pha_mota ? (
                      <p
                        className="text-xs text-slate-600 line-clamp-2"
                        title={img.pha_mota}
                      >
                        {img.pha_mota}
                      </p>
                    ) : (
                      <p className="text-xs text-slate-400 italic">
                        Không có mô tả
                      </p>
                    )}
                  </div>
                ))}
                {g.images.length === 0 && (
                  <p className="text-sm text-slate-400 italic py-2">
                    Chưa có ảnh nào cho tiện nghi này.
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={addOpen}
        onClose={closeAdd}
        title={
          tnMa
            ? `Thêm ảnh cho: ${options.find((o) => o.tn_ma === tnMa)?.tn_ten || ""}`
            : "Thêm tiện nghi cho phòng"
        }
        subtitle={phong?.phong_ten}
        maxWidth="max-w-xl"
        footer={
          <>
            <button type="button" onClick={closeAdd} className={ghostBtnCls}>
              Hủy
            </button>
            <button
              type="button"
              onClick={handleAdd}
              disabled={saving}
              className={primaryBtnCls}
            >
              {saving
                ? "Đang lưu..."
                : isCreating
                  ? "Lưu nháp"
                  : "Lưu tiện nghi"}
            </button>
          </>
        }
      >
        <div className="space-y-5">
          <div>
            <label className={labelCls}>
              Chọn tiện nghi <span className="text-red-500">*</span>
            </label>
            <select
              className={inputCls}
              value={tnMa}
              onChange={(e) => setTnMa(e.target.value)}
              disabled={!!tnMa}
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
            <label className={labelCls}>Hình ảnh & Mô tả chi tiết</label>

            {images.length > 0 && (
              <div className="mb-3 space-y-3">
                {images.map((img, idx) => (
                  <div
                    key={idx}
                    className="flex gap-3 rounded-lg border border-slate-200 bg-white p-3"
                  >
                    <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-slate-200">
                      <img
                        src={img.preview}
                        alt="preview"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        title="Xóa ảnh này"
                        className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white shadow-sm hover:bg-red-600"
                      >
                        <span className="material-symbols-outlined text-[14px]">
                          close
                        </span>
                      </button>
                    </div>

                    <div className="flex flex-1 flex-col justify-between">
                      <input
                        type="text"
                        placeholder="Nhập mô tả cho ảnh này..."
                        className={inputCls}
                        value={img.mota}
                        onChange={(e) => handleMota(idx, e.target.value)}
                      />
                      <label className="mt-2 flex cursor-pointer items-center gap-2">
                        <input
                          type="radio"
                          name="mainImage"
                          checked={img.isMain}
                          onChange={() => handleSetMain(idx)}
                          className="h-4 w-4 accent-blue-500"
                        />
                        <span
                          className={`text-sm ${img.isMain ? "font-semibold text-blue-600" : "text-slate-600"}`}
                        >
                          Chọn làm ảnh chính
                        </span>
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-white py-3 text-sm font-medium text-slate-600 transition hover:border-blue-500 hover:bg-blue-50">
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
        </div>
      </Modal>
    </section>
  );
};

export default PhongTienNghiSection;
