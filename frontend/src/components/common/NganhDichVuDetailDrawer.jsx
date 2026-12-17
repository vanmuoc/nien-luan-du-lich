import ImageThumb from "./ImageThumb";
import { useEffect } from "react";

const NganhDichVuDetailDrawer = ({ isOpen, onClose, category }) => {
  useEffect(() => {
    if (!isOpen || !category) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, category, onClose]);

  if (!category) return null;

  const formatFee = (fee) => {
    if (fee === null || fee === undefined) return "Chưa thiết lập";
    return `${Number(fee).toFixed(2)}%`;
  };

  return (
    <div
      className={`fixed inset-y-0 right-0 z-40 flex items-center justify-center ${
        isOpen ? "" : "pointer-events-none"
      }`}
      style={{ left: "var(--sidebar-offset, 0px)" }}
      inert={!isOpen}
    >
      {/* Backdrop */}
      <div
        className={`absolute inset-0 bg-[#0F172A]/40 backdrop-blur-[2px] transition-opacity duration-300 ${
          isOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
      ></div>

      {/* Popup giữa vùng nội dung, cao theo nội dung (trần 80dvh) */}
      <aside
        className={`relative z-10 flex max-h-[80dvh] w-full max-w-[min(92vw,400px)] flex-col overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest shadow-2xl transition-all duration-200 sm:max-w-[min(80%,400px)] ${
          isOpen ? "scale-100 opacity-100" : "pointer-events-none scale-95 opacity-0"
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Chi tiết ngành hàng"
      >
        {/* Header */}
        <div className="p-6 border-b border-outline-variant/60 flex items-center justify-between bg-surface-container-low">
          <div>
            <h2 className="text-headline-md font-headline-md font-bold text-on-surface">
              Chi Tiết Ngành Hàng
            </h2>
            <p className="text-body-sm font-body-sm text-outline mt-0.5">
              Thông tin cấu hình danh mục dịch vụ
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-11 h-11 sm:w-8 sm:h-8 rounded-lg hover:bg-surface-container text-outline hover:text-on-surface flex items-center justify-center transition-colors"
            aria-label="Đóng"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-auto overflow-y-auto p-6 space-y-6">
          <div className="flex flex-col items-center justify-center p-6 bg-surface-container-low rounded-xl border border-outline-variant/50 text-center">
            <div className="w-16 h-16 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mb-4">
              <ImageThumb
                src={category.ndv_icon}
                name={category.ndv_ten}
                alt={`Icon ${category.ndv_ten}`}
                className="h-8 w-8"
                imgClassName="object-contain"
                textClassName="text-xl"
              />
            </div>
            <h3 className="text-headline-sm font-bold text-primary">
              {category.ndv_ten}
            </h3>
            <span className="mt-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-surface-container-high text-on-surface-variant font-mono">
              {category.ndv_ma}
            </span>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-label-sm font-label-sm text-outline block mb-1">
                  Cấp độ hiện tại
                </label>
                <p className="text-body-md font-semibold text-on-surface">
                  Cấp {category.level}
                </p>
              </div>
              <div>
                <label className="text-label-sm font-label-sm text-outline block mb-1">
                  Thuộc ngành hàng cha
                </label>
                <p className="text-body-md font-mono text-on-surface">
                  {category.ndv_cha || "Không có (Cấp gốc)"}
                </p>
              </div>
            </div>

            <div className="pt-2">
              <label className="text-label-sm font-label-sm text-outline block mb-1">
                Mức phí chiết khấu hiện tại
              </label>
              <div className="p-3 bg-green-50/50 border border-green-200 rounded-lg text-green-700 font-bold text-lg">
                {category.is_leaf && category.pcks_phantram !== null && category.pcks_phantram !== undefined ? (
                  formatFee(category.pcks_phantram)
                ) : (
                  <span className="text-outline text-sm font-normal italic">
                    Không áp dụng cho cấp cha
                  </span>
                )}
              </div>
            </div>
            <div className="pt-2">
              <label className="text-label-sm font-label-sm text-outline block mb-1">
                Mô tả chi tiết
              </label>
              <div className="p-3 bg-surface-container-lowest border border-outline-variant/50 rounded-lg text-body-sm text-on-surface-variant whitespace-pre-line min-h-[100px]">
                {category.ndv_mota || "Không có mô tả chi tiết."}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-outline-variant/60 bg-surface-container-lowest">
          <button
            onClick={onClose}
            className="w-full min-h-11 py-2 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-semibold transition-colors"
          >
            Đóng
          </button>
        </div>
      </aside>
    </div>
  );
};

export default NganhDichVuDetailDrawer;
