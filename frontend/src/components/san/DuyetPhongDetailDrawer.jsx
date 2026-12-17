import { useEffect, useMemo } from "react";
import PhongGallery from "../hotel/phong/PhongGallery";
import PhongTienNghiSection from "../hotel/phong/PhongTienNghiSection";
import PhongBangGiaSection from "../hotel/phong/PhongBangGiaSection";
import PhongLichGia from "../hotel/phong/PhongLichGia";
import { getStatusStyle, buildGalleryImages } from "../hotel/phong/phongShared";
import { formatDienTich } from "../hotel/phong/phongText";
import { moTaPhong } from "../../utils/nhanPhong";

const ReadOnlyField = ({ label, value }) => (
  <div>
    <label className="mb-1.5 block text-sm font-medium text-slate-500">
      {label}
    </label>
    <div className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800">
      {value || "---"}
    </div>
  </div>
);

/** Nhãn phân biệt phòng đại diện của nhóm và phòng độc lập. */
const RoomKindBadge = ({ phong }) => {
  const laDaiDien = Boolean(phong?.nhom_phong_ma);
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        laDaiDien
          ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
          : "bg-teal-50 text-teal-700 border border-teal-200"
      }`}
    >
      {laDaiDien ? "Đại diện" : "Độc lập"}
    </span>
  );
};

const formatThoiGian = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("vi-VN");
};

const DuyetPhongDetailDrawer = ({
  isOpen,
  onClose,
  phong,
  detail,
  loading = false,
  error = "",
  onRetry,
  onApprove,
  onReject,
  isViewOnly = false,
}) => {
  const room = detail?.phong || phong;

  // A11Y-04: đóng drawer bằng `Esc`.
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  const galleryImages = useMemo(
    () =>
      buildGalleryImages({
        roomImages: detail?.hinhAnh || [],
        amenityRows: detail?.tienNghi || [],
      }),
    [detail],
  );

  const tienNghi = detail?.tienNghi || [];

  const gia = useMemo(() => {
    const macDinh = {};
    (detail?.giaMacDinh || []).forEach((row) => {
      macDinh[row.kg_ma] = {
        gp_giathue: row.gp_giathue,
        so_luong: row.so_luong || 1,
      };
    });
    return {
      khungGios: detail?.khungGios || [],
      giaMacDinh: macDinh,
      cacDotGia: detail?.cacDotGia || [],
      lichSuGia: detail?.lichSuGia || [],
      chiecKhauPhanTram: detail?.chiecKhauPhanTram || 0,
      loading,
    };
  }, [detail, loading]);

  if (!isOpen || !phong) return null;

  return (
    <div
      className="fixed inset-y-0 right-0 z-[150] flex items-center justify-center"
      style={{ left: "var(--sidebar-offset, 0px)" }}
    >
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <aside className="relative flex h-[80dvh] max-h-[80dvh] w-full max-w-[min(92vw,1100px)] flex-col overflow-hidden rounded-2xl bg-slate-50 shadow-2xl sm:max-w-[min(80%,1100px)]">
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
                {room ? moTaPhong(room) : ""}
              </h2>
              <RoomKindBadge phong={room} />
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusStyle(room?.ttdp_ma).badge}`}
              >
                {room?.ttdp_ten || "Chưa gửi duyệt"}
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Khách sạn:{" "}
              <span className="font-semibold text-blue-600">
                {room?.ten_khach_san}
              </span>{" "}
              · Mã phòng: {room?.phong_ma}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <span className="material-symbols-outlined text-[28px]">close</span>
          </button>
        </header>

        {/* Body */}
        <div className="flex flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
          {/* Cột Trái */}
          <div className="flex-1 space-y-8 p-4 sm:p-6 lg:overflow-y-auto">
            {loading && (
              <div className="space-y-4" aria-busy="true">
                {[0, 1, 2].map((key) => (
                  <div
                    key={key}
                    className="h-28 animate-pulse rounded-2xl bg-slate-200/70"
                  />
                ))}
                <p className="text-sm text-slate-500">
                  Đang tải ảnh, tiện nghi và bảng giá của phòng...
                </p>
              </div>
            )}

            {!loading && error && (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
                <p className="text-sm font-semibold text-red-700">{error}</p>
                <button
                  type="button"
                  onClick={onRetry}
                  className="mt-3 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-sm font-semibold text-red-600 hover:bg-red-50"
                >
                  Thử lại
                </button>
              </div>
            )}

            {!loading && !error && (
              <>
                <PhongGallery
                  images={galleryImages}
                  isCompact={true}
                  emptyTitle="Khách sạn chưa cập nhật ảnh"
                  emptyHint="Phòng này chưa có ảnh tiện nghi nào."
                />
                <PhongTienNghiSection
                  phong={room}
                  isCreating={false}
                  isReadOnly={true}
                  data={tienNghi}
                  loading={false}
                  reload={() => {}}
                  draftAmenities={[]}
                  setDraftAmenities={() => {}}
                  showToast={() => {}}
                />
                <PhongBangGiaSection
                  phong={room}
                  isCreating={false}
                  isDaiDien={room?.is_dai_dien}
                  isReadOnly={true}
                  readOnlyHint="Chỉ xem — dữ liệu do khách sạn thiết lập"
                  gia={gia}
                  showToast={() => {}}
                  expectedQuantity={1}
                />
                <PhongLichGia phong={room} gia={gia} />
              </>
            )}
          </div>

          {/* Cột Phải */}
          <div className="flex w-full shrink-0 flex-col border-t border-slate-200 bg-white shadow-[-4px_0_15px_-3px_rgba(0,0,0,0.05)] lg:w-[380px] lg:border-l lg:border-t-0">
            <div className="space-y-4 p-4 sm:p-6 lg:flex-1 lg:overflow-y-auto">
              <h3 className="font-bold text-lg text-slate-800 border-b pb-2 mb-4">
                Thông tin chi tiết
              </h3>
              <ReadOnlyField label="Tên phòng" value={room?.phong_ten} />
              <ReadOnlyField label="Số phòng" value={room?.phong_so || "—"} />
              <ReadOnlyField label="Mã phòng" value={room?.phong_ma} />
              <ReadOnlyField
                label="Khu / Tầng"
                value={[room?.khu_ten, room?.tang_ten]
                  .filter(Boolean)
                  .join(" / ")}
              />
              <ReadOnlyField
                label="Sức chứa"
                value={`${room?.phong_succhua || "?"} người`}
              />
              <ReadOnlyField
                label="Diện tích"
                value={formatDienTich(room?.phong_dientich) || "—"}
              />
              <ReadOnlyField label="Ngành dịch vụ" value={room?.ndv_ten} />
              <ReadOnlyField label="Danh mục phòng" value={room?.dmp_ten} />
              <ReadOnlyField label="Loại phòng" value={room?.lp_ten} />
              <ReadOnlyField
                label="Thời gian gửi duyệt"
                value={formatThoiGian(room?.thoigian)}
              />
              {room?.so_phong_vat_ly > 0 && (
                <ReadOnlyField
                  label="Phòng vật lý trong nhóm"
                  value={`${room.so_phong_vat_ly} phòng (kế thừa trạng thái)`}
                />
              )}

              <div className="mt-6">
                <p className="text-xs text-slate-500 uppercase font-semibold mb-2">
                  Lời nhắn từ Khách sạn
                </p>
                <div className="text-sm text-slate-700 italic border-l-2 border-blue-400 pl-3 py-2 bg-slate-50 rounded">
                  {room?.yeu_cau_ks
                    ? `"${room.yeu_cau_ks}"`
                    : "Không có lời nhắn."}
                </div>
              </div>

              {room?.phan_hoi_san && (
                <div>
                  <p className="text-xs text-slate-500 uppercase font-semibold mb-2">
                    Phản hồi của Sàn
                  </p>
                  <div className="text-sm text-slate-700 border-l-2 border-emerald-400 pl-3 py-2 bg-emerald-50 rounded">
                    "{room.phan_hoi_san}"
                  </div>
                </div>
              )}
            </div>

            {/* Nút thao tác (Chỉ hiện khi không phải là ViewOnly) */}
            {!isViewOnly && (
              <div className="p-6 border-t border-slate-100 bg-slate-50">
                {room?.so_phong_vat_ly > 0 && (
                  <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700 border border-amber-100">
                    Thao tác áp dụng cho phòng đại diện và toàn bộ{" "}
                    {room.so_phong_vat_ly} phòng vật lý của nhóm.
                  </p>
                )}
                {room?.ttdp_ma === "TTDP02" ? (
                  <div className="space-y-3">
                    <button
                      onClick={() => onApprove(room.phong_ma)}
                      className="w-full flex items-center justify-center gap-2 bg-emerald-500 text-white py-3 rounded-xl font-bold hover:bg-emerald-600 transition shadow-sm"
                    >
                      <span className="material-symbols-outlined">
                        check_circle
                      </span>
                      Duyệt Phòng Này
                    </button>
                    <button
                      onClick={() => onReject(room.phong_ma)}
                      className="w-full flex items-center justify-center gap-2 bg-white text-red-500 border border-red-200 py-3 rounded-xl font-bold hover:bg-red-50 transition"
                    >
                      <span className="material-symbols-outlined">cancel</span>
                      Từ chối duyệt
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl bg-blue-50 p-4 text-sm text-blue-700 border border-blue-100 text-center">
                    Phòng này đã được xử lý ({room?.ttdp_ten}). Không thể thao
                    tác.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};

export default DuyetPhongDetailDrawer;
