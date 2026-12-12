// src/components/san/LocationFilterFeedback.jsx

/**
 * Tóm tắt các cấp đang lọc + lỗi tải danh mục kèm nút thử lại.
 * Component thuần props, không gọi API.
 *
 * @param {object} props
 * @param {Array<{key:string, label:string, text:string}>} props.chips
 * @param {Array<{key:string, message:string, reload:() => void}>} props.errors
 * @param {(level:string) => void} props.onRemove
 */
const LocationFilterFeedback = ({ chips, errors, onRemove }) => (
  <>
    {chips.length > 0 && (
      <div className="mt-3 flex flex-wrap items-center gap-2" aria-live="polite">
        <span className="text-label-sm font-semibold text-on-surface-variant">Đang lọc:</span>
        {chips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            onClick={() => onRemove(chip.key)}
            aria-label={`Bỏ lọc ${chip.label}: ${chip.text}`}
            title="Bỏ bộ lọc này"
            className="inline-flex max-w-full items-center gap-1 rounded-full bg-primary-container px-2.5 py-1 text-label-sm font-semibold text-on-primary-container transition-colors hover:bg-primary focus:outline-none focus:ring-2 focus:ring-primary-container"
          >
            <span className="truncate">{chip.text}</span>
            <span aria-hidden="true" className="material-symbols-outlined text-[16px]">
              close
            </span>
          </button>
        ))}
      </div>
    )}

    {errors.length > 0 && (
      <div
        role="alert"
        className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-error/30 bg-error-container px-3 py-2 text-label-sm text-on-error-container"
      >
        <span className="min-w-0">
          Không tải được danh mục: {errors[0].message}
          {errors.length > 1 ? ` (+${errors.length - 1} lỗi khác)` : ""}
        </span>
        <button
          type="button"
          onClick={() => errors.forEach((item) => item.reload())}
          className="font-semibold underline underline-offset-2 hover:no-underline focus:outline-none focus:ring-2 focus:ring-primary-container"
        >
          Thử lại
        </button>
      </div>
    )}
  </>
);

export default LocationFilterFeedback;
