import { useMemo } from "react";
import usePhongGia from "../../hooks/usePhongGia";
import usePhongTienNghi from "../../hooks/usePhongTienNghi";
import PhongGallery from "../hotel/phong/PhongGallery";
import PhongTienNghiSection from "../hotel/phong/PhongTienNghiSection";
import PhongBangGiaSection from "../hotel/phong/PhongBangGiaSection";
import PhongLichGia from "../hotel/phong/PhongLichGia";
import { getImageUrl, getStatusStyle } from "../hotel/phong/phongShared";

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

const DuyetPhongDetailDrawer = ({
  isOpen,
  onClose,
  phong,
  onApprove,
  onReject,
  isViewOnly = false, // ✅ Thêm prop này
}) => {
  const gia = usePhongGia(phong?.phong_ma, phong?.ks_ma);
  const tn = usePhongTienNghi(phong?.phong_ma);

  const galleryImages = useMemo(
    () =>
      (tn.data || [])
        .filter((i) => i.pha_link)
        .map((i) => ({
          key: i.pha_ma,
          src: getImageUrl(i.pha_link),
          alt: i.pha_mota || i.tn_ten,
          caption: i.tn_ten,
        })),
    [tn.data],
  );

  if (!isOpen || !phong) return null;

  return (
    <div className="fixed inset-0 z-[150] flex justify-end">
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <aside className="relative flex h-full w-full max-w-[1300px] flex-col bg-slate-50 shadow-2xl animate-slide-in">
        {/* Header */}
        <header className="shrink-0 border-b border-slate-200 bg-white px-6 py-4 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold text-slate-900">
                {phong.phong_ten}
              </h2>
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusStyle(phong.ttdp_ma).badge}`}
              >
                {phong.ttdp_ten}
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Khách sạn:{" "}
              <span className="font-semibold text-blue-600">
                {phong.ten_khach_san}
              </span>{" "}
              · Mã phòng: {phong.phong_ma}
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
        <div className="flex flex-1 overflow-hidden">
          {/* Cột Trái */}
          <div className="flex-1 overflow-y-auto p-6 space-y-8">
            <PhongGallery
              images={galleryImages}
              isCompact={true}
              emptyTitle="Khách sạn chưa cập nhật ảnh"
              emptyHint="Phòng này chưa có ảnh tiện nghi nào."
            />
            <PhongTienNghiSection
              phong={phong}
              isCreating={false}
              isReadOnly={true}
              data={tn.data}
              loading={tn.loading}
              reload={() => {}}
              draftAmenities={[]}
              setDraftAmenities={() => {}}
              showToast={() => {}}
            />
            <PhongBangGiaSection
              phong={phong}
              isCreating={false}
              isDaiDien={phong.is_dai_dien}
              isReadOnly={true}
              gia={gia}
              showToast={() => {}}
              expectedQuantity={1}
            />
            <PhongLichGia phong={phong} gia={gia} />
          </div>

          {/* Cột Phải */}
          <div className="w-[380px] shrink-0 border-l border-slate-200 bg-white flex flex-col shadow-[-4px_0_15px_-3px_rgba(0,0,0,0.05)]">
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <h3 className="font-bold text-lg text-slate-800 border-b pb-2 mb-4">
                Thông tin chi tiết
              </h3>
              <ReadOnlyField label="Tên phòng" value={phong.phong_ten} />
              <ReadOnlyField
                label="Sức chứa"
                value={`${phong.phong_succhua || "?"} người`}
              />
              <ReadOnlyField label="Ngành dịch vụ" value={phong.ndv_ten} />
              <ReadOnlyField label="Danh mục phòng" value={phong.dmp_ten} />
              <ReadOnlyField label="Loại phòng" value={phong.lp_ten} />
              {phong.so_phong_vat_ly > 0 && (
                <ReadOnlyField
                  label="Phòng vật lý trong nhóm"
                  value={`${phong.so_phong_vat_ly} phòng (kế thừa trạng thái)`}
                />
              )}

              <div className="mt-6">
                <p className="text-xs text-slate-500 uppercase font-semibold mb-2">
                  Lời nhắn từ Khách sạn
                </p>
                <div className="text-sm text-slate-700 italic border-l-2 border-blue-400 pl-3 py-2 bg-slate-50 rounded">
                  {phong.yeu_cau_ks
                    ? `"${phong.yeu_cau_ks}"`
                    : "Không có lời nhắn."}
                </div>
              </div>
            </div>

            {/* Nút thao tác (Chỉ hiện khi không phải là ViewOnly) */}
            {!isViewOnly && (
              <div className="p-6 border-t border-slate-100 bg-slate-50">
                {phong.so_phong_vat_ly > 0 && (
                  <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700 border border-amber-100">
                    Thao tác áp dụng cho phòng đại diện và toàn bộ{" "}
                    {phong.so_phong_vat_ly} phòng vật lý của nhóm.
                  </p>
                )}
                {phong.ttdp_ma === "TTDP02" ? (
                  <div className="space-y-3">
                    <button
                      onClick={() => onApprove(phong.phong_ma)}
                      className="w-full flex items-center justify-center gap-2 bg-emerald-500 text-white py-3 rounded-xl font-bold hover:bg-emerald-600 transition shadow-sm"
                    >
                      <span className="material-symbols-outlined">
                        check_circle
                      </span>
                      Duyệt Phòng Này
                    </button>
                    <button
                      onClick={() => onReject(phong.phong_ma)}
                      className="w-full flex items-center justify-center gap-2 bg-white text-red-500 border border-red-200 py-3 rounded-xl font-bold hover:bg-red-50 transition"
                    >
                      <span className="material-symbols-outlined">cancel</span>
                      Từ chối duyệt
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl bg-blue-50 p-4 text-sm text-blue-700 border border-blue-100 text-center">
                    Phòng này đã được xử lý ({phong.ttdp_ten}). Không thể thao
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
