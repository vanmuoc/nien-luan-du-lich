// src/components/thongke/thongKeFormat.js
/**
 * Hằng số/định dạng dùng chung cho 2 trang thống kê của khách sạn
 * (UC-KS-THONGKE-01, UC-KS-THONGKE-02). Tách khỏi file component để
 * `react-refresh` không báo lỗi (chỉ file component mới export component).
 */

/** Ô lọc/ô nhập dùng chung - co giãn 100%, không đặt trần px (FE-RSP-07). */
export const O_LOC =
  'min-h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary';

export const NHAN_LOC =
  'mb-1 block text-xs font-semibold uppercase tracking-wide text-on-surface-variant';

/** `1500000` → `1.500.000 đ`; rỗng/NaN → `0 đ`. */
export const tien = (value) => `${Number(value || 0).toLocaleString('vi-VN')} đ`;

/** Điểm trung bình; chưa có dữ liệu → `—`. */
export const diem = (value, soLe = 2) =>
  value === null || value === undefined || Number.isNaN(Number(value))
    ? '—'
    : Number(value).toFixed(soLe);
