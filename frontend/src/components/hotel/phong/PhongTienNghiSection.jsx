import { useState, useEffect, useMemo } from "react";
import { tienNghiPhongService } from "../../../services/khachsan/tienNghiPhongService";
import { tienNghiService } from "../../../services/san/tienNghiService";
import { phongService } from "../../../services/khachsan/phongService";
import { useConfirm } from "../../../contexts/ConfirmContext";
import ImageThumb from "../../common/ImageThumb";
import TienNghiPickerModal from "./TienNghiPickerModal";
import { iconForTienNghi, sectionTitleCls } from "./phongShared";
import { moTaPhong } from "../../../utils/nhanPhong";

const PhongTienNghiSection = ({
  phong,
  isCreating,
  isReadOnly,
  shareNote = "",
  data = [],
  loading,
  reload,
  draftAmenities = [],
  setDraftAmenities,
  showToast,
  reloadPhong,
}) => {
  const confirm = useConfirm();
  const locked = !phong && !isCreating;

  const [options, setOptions] = useState([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  // Mở hộp thoại từ nút "+ Thêm ảnh" của một khối: chỉ sửa ảnh cho tiện nghi đó.
  const [presetTnMa, setPresetTnMa] = useState("");

  // ✅ State local để cập nhật UI ngay lập tức khi sắp xếp
  const [localGroups, setLocalGroups] = useState([]);
  // Bản `groups` đã đồng bộ vào localGroups (tránh vòng lặp render).
  const [syncedGroups, setSyncedGroups] = useState(null);
  const [isUpdatingOrder, setIsUpdatingOrder] = useState(false);

  useEffect(() => {
    if (!pickerOpen || options.length > 0) return;
    tienNghiService
      .lookup()
      .then(setOptions)
      .catch((e) => console.error(e));
  }, [pickerOpen, options.length]);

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
        // Tiện nghi có thể không cần ảnh: dòng `pha_link` rỗng chỉ để đánh dấu
        // phòng có tiện nghi đó, không hiển thị thành khung ảnh trống.
        if (cur.pha_link) map.get(cur.tn_ma).images.push(cur);
      });
    }
    return [...map.values()];
  }, [data, draftAmenities, isCreating]);

  // Đồng bộ localGroups khi dữ liệu gốc thay đổi (điều chỉnh state ngay trong
  // render thay vì effect để tránh render dây chuyền).
  if (syncedGroups !== groups) {
    setSyncedGroups(groups);
    setLocalGroups(groups);
  }

  // Ẩn tiện nghi đã có khỏi danh sách chọn (tránh thêm trùng khối).
  const availableOptions = useMemo(() => {
    const existing = new Set(groups.map((group) => group.tn_ma));
    return options.filter((option) => !existing.has(option.tn_ma));
  }, [groups, options]);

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
    } catch {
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
    } catch {
      showToast("Lỗi khi sắp xếp ảnh", "error");
      setLocalGroups(groups);
    } finally {
      setIsUpdatingOrder(false);
    }
  };

  const openAdd = (preset = "") => {
    setPresetTnMa(preset);
    setPickerOpen(true);
  };

  const closeAdd = () => {
    setPresetTnMa("");
    setPickerOpen(false);
  };

  /**
   * Nhận tiện nghi đã chọn từ hộp thoại dùng chung.
   * - "+ Thêm ảnh" cho tiện nghi đã gắn: dùng API multipart cũ (ảnh nối tiếp).
   * - Tạo phòng: lưu vào danh sách nháp.
   * - Phòng đã tạo: `POST /tien-nghi-phong/bulk` trong một transaction.
   */
  const handleSave = async (picked) => {
    try {
      // "+ Thêm ảnh" cho tiện nghi đã gắn: dùng API multipart cũ, ảnh nối tiếp.
      if (!isCreating && presetTnMa) {
        if (!phong?.phong_ma)
          throw new Error("Không tìm thấy thông tin phòng.");
        const files = picked[0]?.images || [];
        if (files.length === 0) {
          showToast("Vui lòng chọn ít nhất một ảnh.", "error");
          return;
        }
        const formData = new FormData();
        formData.append("tn_ma", presetTnMa);
        formData.append("phong_ma", phong.phong_ma);
        files.forEach((image) => formData.append("images", image.file));
        formData.append(
          "metadata",
          JSON.stringify(
            files.map((image) => ({
              mota: image.mota,
              anhchinh: image.isMain,
            })),
          ),
        );
        await tienNghiPhongService.addImage(formData);
        showToast(`Đã thêm ${files.length} ảnh cho tiện nghi!`);
        closeAdd();
        reload();
        if (reloadPhong) reloadPhong();
        return;
      }

      // Upload ảnh trước (từng file) rồi mới ghi tiện nghi trong một lần.
      const amenities = [];
      for (const item of picked) {
        const images = [];
        for (const image of item.images) {
          const formData = new FormData();
          formData.append("image", image.file);
          const uploaded = await phongService.uploadImage(formData);
          images.push({
            link: uploaded.url,
            mota: image.mota,
            anhchinh: image.isMain,
          });
        }
        amenities.push({ tn_ma: item.tn_ma, tn_ten: item.tn_ten, images });
      }

      if (isCreating) {
        setDraftAmenities((prev) => {
          const next = prev.map((entry) => ({
            ...entry,
            images: [...entry.images],
          }));
          amenities.forEach((amenity) => {
            const index = next.findIndex(
              (entry) => entry.tn_ma === amenity.tn_ma,
            );
            if (index > -1) {
              next[index] = {
                ...next[index],
                images: [...next[index].images, ...amenity.images],
              };
            } else {
              next.push({
                tn_ma: amenity.tn_ma,
                tn_ten: amenity.tn_ten,
                images: amenity.images,
              });
            }
          });
          return next;
        });
        showToast(`Đã thêm ${amenities.length} tiện nghi nháp!`);
      } else {
        if (!phong?.phong_ma)
          throw new Error("Không tìm thấy thông tin phòng.");

        await tienNghiPhongService.addMany({
          phong_ma: phong.phong_ma,
          amenities: amenities.map(({ tn_ma, images }) => ({ tn_ma, images })),
        });
        showToast(`Đã thêm ${amenities.length} tiện nghi!`);
      }

      closeAdd();

      if (!isCreating) {
        reload();
        if (reloadPhong) reloadPhong();
      }
    } catch (e) {
      showToast(
        e.response?.data?.message || e.message || "Lỗi khi thêm tiện nghi",
        "error",
      );
      throw e;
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
    } catch {
      showToast("Lỗi khi gỡ", "error");
    }
  };

  const presetTen =
    localGroups.find((group) => group.tn_ma === presetTnMa)?.tn_ten || "";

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

      {!locked && !isReadOnly && shareNote && (
        <p className="mb-3 flex items-start gap-1.5 rounded-sm border border-dashed border-blue-300 bg-blue-50 px-3 py-2 text-xs text-blue-700">
          <span className="material-symbols-outlined text-[16px]">info</span>
          <span className="min-w-0">{shareNote}</span>
        </p>
      )}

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
              <div className="mb-3 flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-2">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="material-symbols-outlined shrink-0 text-[24px] text-blue-600">
                    {iconForTienNghi(g.tn_ten)}
                  </span>
                  <h3 className="min-w-0 break-words text-lg font-bold text-slate-800">
                    {g.tn_ten}
                  </h3>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
                    {g.images.length > 0 ? `${g.images.length} ảnh` : "Không cần ảnh"}
                  </span>
                </div>

                {!isReadOnly && (
                  <div className="flex flex-wrap items-center gap-3">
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

              {g.images.length > 0 && (
                <div className="flex gap-4 overflow-x-auto pb-2">
                  {g.images.map((img, imgIndex) => (
                  <div
                    key={img.pha_ma}
                    className="w-32 shrink-0 space-y-1 relative group"
                  >
                    <div className="relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                      <ImageThumb
                        src={img.pha_link}
                        name={g.tn_ten}
                        alt={img.pha_mota || g.tn_ten}
                        className="h-full w-full"
                        imgClassName="object-cover transition hover:scale-105"
                        textClassName="text-sm"
                      />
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
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {pickerOpen && (
        <TienNghiPickerModal
          onClose={closeAdd}
          mode={isCreating ? "draft" : "single"}
          title={
            presetTnMa
              ? `Thêm ảnh cho: ${presetTen}`
              : "Thêm tiện nghi cho phòng"
          }
          subtitle={moTaPhong(phong)}
          options={availableOptions}
          preset={
            presetTnMa
              ? { tn_ma: presetTnMa, tn_ten: presetTen || "Tiện nghi" }
              : null
          }
          onSave={handleSave}
          showToast={showToast}
        />
      )}
    </section>
  );
};

export default PhongTienNghiSection;
