import { PAGE_SIZES } from "../../config/pagination";

/**
 * Thanh phân trang dùng chung — FE-PAG-03/04/07.
 * Luôn hiển thị cả khi danh sách ngắn ("1–7 / 7"), chỉ ẩn nút không dùng được.
 */
const Pagination = ({
  page = 1,
  pageSize = 20,
  total = 0,
  totalPages = 0,
  onPageChange,
  onPageSizeChange,
  disabled = false,
  className = "",
}) => {
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const pages = Math.max(totalPages, 1);

  const buttonClass =
    "inline-flex h-11 w-11 items-center justify-center rounded-lg border border-outline-variant text-on-surface transition-colors hover:bg-surface-container-low disabled:cursor-not-allowed disabled:opacity-40 sm:h-9 sm:w-9";

  return (
    <nav
      aria-label="Phân trang"
      className={`mt-4 flex flex-col gap-3 text-body-sm font-body-sm text-on-surface-variant sm:flex-row sm:items-center sm:justify-between ${className}`}
    >
      <p>
        <span className="font-semibold text-on-surface">
          {from}–{to}
        </span>{" "}
        / {total}
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2">
          <span>Số dòng</span>
          <select
            aria-label="Số dòng mỗi trang"
            className="h-11 min-w-[4.5rem] rounded-lg border border-outline-variant bg-surface-container-lowest pl-2 pr-8 text-on-surface sm:h-9"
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

        <span className="px-1 whitespace-nowrap">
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
