// src/components/thongke/ThongKeUI.jsx
/**
 * Thành phần dùng chung cho 2 trang thống kê của khách sạn
 * (UC-KS-THONGKE-01, UC-KS-THONGKE-02). Chỉ nhận props, không gọi API (FE-CP-01).
 * Hằng số/định dạng nằm ở `thongKeFormat.js`.
 */

/** Thẻ số liệu ở đầu trang. */
export const TheSoLieu = ({ nhan, giaTri, icon, ghiChu, noiBat = false }) => (
  <div
    className={`rounded-2xl border p-4 ${
      noiBat
        ? 'border-primary/40 bg-primary-container/10'
        : 'border-outline-variant/70 bg-surface-container-lowest'
    }`}
  >
    <div className="flex items-center gap-2 text-on-surface-variant">
      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
        {icon}
      </span>
      <p className="text-xs font-semibold uppercase tracking-wide">{nhan}</p>
    </div>
    <p className="mt-1 break-words text-xl font-bold text-on-surface sm:text-2xl">{giaTri}</p>
    {ghiChu ? <p className="mt-0.5 text-xs text-on-surface-variant">{ghiChu}</p> : null}
  </div>
);

/** Khung tải: giữ chỗ đúng chiều cao để trang không nhảy (FE-LZY-07). */
export const TaiKhoi = ({ soDong = 3, className = '' }) => (
  <div className={`space-y-2 ${className}`} aria-hidden="true">
    {Array.from({ length: soDong }).map((_, index) => (
      <div
        key={index}
        className="h-16 animate-pulse rounded-xl border border-outline-variant/60 bg-surface-container-low"
      />
    ))}
  </div>
);

/** Khung lỗi + nút thử lại. */
export const LoiKhoi = ({ message, onRetry }) => (
  <div
    role="alert"
    className="flex flex-col items-start gap-2 rounded-xl border border-outline-variant bg-surface-container-low px-4 py-4 text-sm text-on-surface-variant sm:flex-row sm:items-center sm:justify-between"
  >
    <span className="min-w-0 break-words">Không tải được dữ liệu: {message}</span>
    {onRetry ? (
      <button
        type="button"
        onClick={onRetry}
        className="min-h-11 shrink-0 rounded-lg border border-outline-variant px-3 font-medium text-on-surface transition hover:bg-surface-container-lowest sm:min-h-9"
      >
        Thử lại
      </button>
    ) : null}
  </div>
);

/** Khung rỗng. */
export const RongKhoi = ({ children }) => (
  <p className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-4 py-10 text-center text-sm text-on-surface-variant">
    {children}
  </p>
);

/** Bảng cuộn ngang + cột đầu dính (FE-RSP-05, FE-RSP-06). */
export const Bang = ({ children, className = '', minWidthClass = 'min-w-[52rem]' }) => (
  <div
    className={`w-full overflow-x-auto rounded-xl border border-outline-variant/70 bg-surface-container-lowest ${className}`}
  >
    <table className={`w-full ${minWidthClass} border-collapse text-left text-sm`}>{children}</table>
  </div>
);

const O_DINH = 'sticky left-0 z-10 bg-surface-container-lowest';

/** Ô tiêu đề, cột đầu dính khi cuộn ngang. */
export const Th = ({ children, dau = false, canPhai = false, className = '' }) => (
  <th
    scope="col"
    className={`whitespace-nowrap border-b border-outline-variant/70 px-3 py-2.5 text-xs font-semibold uppercase tracking-wide text-on-surface-variant ${
      dau ? O_DINH : ''
    } ${canPhai ? 'text-right' : ''} ${className}`}
  >
    {children}
  </th>
);

/** Ô dữ liệu, cột đầu dính khi cuộn ngang. */
export const Td = ({ children, dau = false, canPhai = false, className = '' }) => (
  <td
    className={`border-b border-outline-variant/40 px-3 py-2.5 align-top text-on-surface ${
      dau ? `${O_DINH} font-medium` : ''
    } ${canPhai ? 'whitespace-nowrap text-right tabular-nums' : ''} ${className}`}
  >
    {children}
  </td>
);

/** Dải cảnh báo số liệu tạm tính / phạm vi. */
export const CanhBao = ({ children, tone = 'canh-bao' }) => (
  <div
    role="note"
    className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-sm ${
      tone === 'loi'
        ? 'border-error/40 bg-error/10 text-on-surface'
        : 'border-amber-500/40 bg-amber-500/10 text-on-surface'
    }`}
  >
    <span className="material-symbols-outlined text-[18px] text-amber-600" aria-hidden="true">
      info
    </span>
    <span className="min-w-0 break-words">{children}</span>
  </div>
);
