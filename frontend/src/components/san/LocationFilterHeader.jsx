// src/components/san/LocationFilterHeader.jsx

/** Tiêu đề khối lọc địa lý + nút xóa toàn bộ bộ lọc. */
const LocationFilterHeader = ({ titleId, showHotel, hasFilter, onClear }) => (
  <div className="flex flex-wrap items-start justify-between gap-2">
    <div className="min-w-0">
      <h2
        id={titleId}
        className="flex items-center gap-1.5 text-label-lg font-semibold text-on-surface"
      >
        <span aria-hidden="true" className="material-symbols-outlined text-[20px] text-primary">
          filter_alt
        </span>
        Lọc theo địa lý
      </h2>
      <p className="text-label-sm text-on-surface-variant">
        Chọn tỉnh → xã {showHotel ? "→ khách sạn " : ""}để thu hẹp danh sách.
      </p>
    </div>

    {hasFilter && (
      <button
        type="button"
        onClick={onClear}
        className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-outline-variant px-3 text-label-sm font-semibold text-on-surface transition-colors hover:bg-surface-container-low focus:outline-none focus:ring-2 focus:ring-primary-container"
      >
        <span aria-hidden="true" className="material-symbols-outlined text-[18px]">
          filter_alt_off
        </span>
        Xóa bộ lọc
      </button>
    )}
  </div>
);

export default LocationFilterHeader;
