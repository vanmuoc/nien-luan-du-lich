import { PAGE_SIZES } from "../../config/pagination";

/**
 * Thanh phân trang dùng chung — FE-PAG-03/04/07.
 * Luôn hiển thị cả khi danh sách ngắn ("1–7 / 7"), chỉ ẩn nút không dùng được.
 *
 * `summary` thay cho cụm "1–20 / 24" khi trang **không đều số dòng** (phân trang theo nhóm,
 * `TON-29`); `sizeLabel` đổi nhãn ô chọn số dòng (mặc định "Số dòng").
 */
const Pagination = ({
  page = 1,
  pageSize = 20,
  total = 0,
  totalPages = 0,
  totalLabel = "",
  summary = "",
  sizeLabel = "Số dòng",
  onPageChange,
  onPageSizeChange,
  disabled = false,
  className = "",
  compact = false,
  stacked = false,
}) => {
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const pages = Math.max(totalPages, 1);

  const buttonClass = compact
    ? "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-outline-variant text-on-surface transition-colors hover:bg-surface-container-low disabled:cursor-not-allowed disabled:opacity-40"
    : "inline-flex h-11 w-11 items-center justify-center rounded-lg border border-outline-variant text-on-surface transition-colors hover:bg-surface-container-low disabled:cursor-not-allowed disabled:opacity-40 sm:h-9 sm:w-9";

  return (
    <nav
      aria-label="Phân trang"
      className={`mt-4 flex flex-wrap flex-col gap-3 text-body-sm font-body-sm text-on-surface-variant ${
        stacked ? "" : "sm:flex-row sm:items-center sm:justify-between"
      } ${className}`}
    >
      {summary ? (
        <p className="whitespace-nowrap">{summary}</p>
      ) : (
        <p className="whitespace-nowrap">
          <span className="font-semibold text-on-surface">
            {from}–{to}
          </span>{" "}
          / {total}
          {totalLabel ? ` ${totalLabel}` : ""}
        </p>
      )}

      <div
        className={
          compact
            ? "grid grid-cols-[auto_1fr_auto] items-center gap-2"
            : "flex flex-wrap items-center gap-2"
        }
      >
        <label
          className={
            compact ? "col-span-3 flex items-center gap-2" : "flex items-center gap-2"
          }
        >
          <span className={compact ? "sr-only" : undefined}>{sizeLabel}</span>
          <select
            aria-label="Số dòng mỗi trang"
            className={`min-w-[4.5rem] rounded-lg border border-outline-variant bg-surface-container-lowest pl-2 pr-8 text-on-surface sm:h-9 ${
              compact ? "h-9" : "h-11"
            }`}
            value={pageSize}
            onChange={(event) => onPageSizeChange?.(Number(event.target.value))}
            disabled={disabled}
          >
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          className={buttonClass}
          onClick={() => onPageChange?.(page - 1)}
          disabled={disabled || page <= 1}
          aria-label="Trang trước"
        >
          <span className="material-symbols-outlined text-[18px]">chevron_left</span>
        </button>

        <span className={`whitespace-nowrap px-1 ${compact ? "text-center" : ""}`}>
          Trang <span className="font-semibold text-on-surface">{page}</span> / {pages}
        </span>

        <button
          type="button"
          className={buttonClass}
          onClick={() => onPageChange?.(page + 1)}
          disabled={disabled || page >= pages}
          aria-label="Trang sau"
        >
          <span className="material-symbols-outlined text-[18px]">chevron_right</span>
        </button>
      </div>
    </nav>
  );
};

export default Pagination;
