// src/components/hotel/phong/PhongBulkBar.jsx
/** Thanh nổi sửa hàng loạt cho các phòng đang tick (UC-KS-PHONG-02). */
const PhongBulkBar = ({ count, onOpenGia, onOpenTienNghi }) => {
  if (!count) return null;

  return (
    <div className="fixed bottom-8 left-1/2 z-40 flex max-w-[90vw] -translate-x-1/2 items-center gap-4 overflow-x-auto rounded-full bg-slate-900 px-5 py-3 text-white shadow-2xl">
      <div className="flex items-center gap-2 whitespace-nowrap">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-500 text-xs font-bold text-white">
          {count}
        </span>
        <span className="text-sm font-medium">phòng được chọn</span>
      </div>
      <div className="h-6 w-px bg-slate-700" />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onOpenGia}
          className="flex items-center gap-1 whitespace-nowrap rounded-full bg-white/10 px-4 py-1.5 text-sm font-semibold transition-colors hover:bg-white/20"
        >
          <span className="material-symbols-outlined text-[18px]">
            payments
          </span>{" "}
          Bảng giá
        </button>
        <button
          type="button"
          onClick={onOpenTienNghi}
          className="flex items-center gap-1 whitespace-nowrap rounded-full bg-white/10 px-4 py-1.5 text-sm font-semibold transition-colors hover:bg-white/20"
        >
          <span className="material-symbols-outlined text-[18px]">wifi</span>{" "}
          Tiện nghi
        </button>
      </div>
    </div>
  );
};

export default PhongBulkBar;
