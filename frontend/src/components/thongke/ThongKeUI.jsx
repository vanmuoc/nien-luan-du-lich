// src/components/thongke/ThongKeUI.jsx
import { diem } from './thongKeFormat';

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

/**
 * Chip lọc của trang thống kê: bấm là áp dụng ngay (không có nút “Áp dụng” - TK-16).
 * `active` vẽ trạng thái đang chọn; kèm số đếm trong `children` nếu API đã trả.
 */
export const ChipLoc = ({ children, onClick, active = false, title, className = '' }) => (
  <button
    type="button"
    onClick={onClick}
    title={title}
    aria-pressed={active}
    className={`inline-flex min-h-11 min-w-0 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold transition-colors sm:min-h-9 ${
      active
        ? 'border-primary bg-primary text-on-primary'
        : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low'
    } ${className}`}
  >
    {children}
  </button>
);

/** Màu theo ngưỡng điểm: ≥4 tốt, ≥3 trung bình, còn lại yếu (luôn kèm số, không chỉ màu). */
const mauDiem = (value) => {
  if (value >= 4) return 'bg-emerald-500';
  if (value >= 3) return 'bg-amber-500';
  return 'bg-rose-500';
};

/** Thanh 5 vạch cho một điểm trung bình (thay biểu đồ, TK-12). */
export const ThanhDiem = ({ giaTri }) => {
  const so = Number(giaTri);
  const hopLe = giaTri !== null && giaTri !== undefined && Number.isFinite(so);
  const soVach = hopLe ? Math.max(0, Math.min(5, Math.round(so))) : 0;

  return (
    <div
      className="mt-2 flex gap-1"
      role="img"
      aria-label={hopLe ? `Điểm ${so}/5` : 'Chưa có điểm'}
    >
      {[1, 2, 3, 4, 5].map((vach) => (
        <span
          key={vach}
          className={`h-1.5 flex-1 rounded-full ${
            vach <= soVach && hopLe ? mauDiem(so) : 'bg-surface-container-high'
          }`}
        />
      ))}
    </div>
  );
};

/** Thẻ một loại nhận xét: điểm trung bình + số lượng + thanh 5 vạch. */
export const TheDiem = ({ nhan, icon, giaTri, soLuong = 0 }) => {
  const hopLe = giaTri !== null && giaTri !== undefined && !Number.isNaN(Number(giaTri));

  return (
    <div className="min-w-0 rounded-xl border border-outline-variant/70 bg-surface-container-lowest p-3">
      <div className="flex items-center gap-1.5 text-on-surface-variant">
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          {icon}
        </span>
        <p className="min-w-0 truncate text-xs font-semibold uppercase tracking-wide">{nhan}</p>
      </div>
      <p className="mt-1 flex flex-wrap items-baseline gap-1">
        <span className="text-lg font-bold text-on-surface">{hopLe ? diem(giaTri, 1) : '—'}</span>
        <span className="text-xs font-medium text-on-surface-variant">/5</span>
        <span className="text-xs text-on-surface-variant">· {Number(soLuong) || 0} nhận xét</span>
      </p>
      <ThanhDiem giaTri={hopLe ? giaTri : null} />
    </div>
  );
};

/** Thanh tỷ lệ nhỏ trong ô bảng (đã phản hồi / tổng). */
export const ThanhTyLe = ({ tu = 0, mau = 0, nhan = 'Tỷ lệ' }) => {
  const chua = Number(tu) || 0;
  const da = Number(mau) || 0;
  const tong = chua + da;
  const phanTram = tong > 0 ? Math.round((da / tong) * 100) : 0;

  return (
    <div
      className="mt-1 ml-auto h-1.5 w-full min-w-[3rem] max-w-[5rem] rounded-full bg-surface-container-high"
      role="img"
      aria-label={`${nhan}: ${phanTram}%`}
    >
      <div className="h-1.5 rounded-full bg-emerald-500" style={{ width: `${phanTram}%` }} />
    </div>
  );
};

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
