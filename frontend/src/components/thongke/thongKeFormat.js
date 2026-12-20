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

/** `Date` → `YYYY-MM-DD` theo giờ máy (không dùng `toISOString` - TK-13). */
export const ngayISO = (date) => {
  const thang = String(date.getMonth() + 1).padStart(2, '0');
  const ngay = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${thang}-${ngay}`;
};

/** Hôm nay dạng `YYYY-MM-DD`. */
export const homNay = () => ngayISO(new Date());

/** Ngày đầu tháng hiện tại dạng `YYYY-MM-DD`. */
export const dauThang = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
};

/** Lùi `soNgay` ngày so với hôm nay (dùng cho preset 7 ngày / mở rộng 90 ngày). */
export const luiNgay = (soNgay) => {
  const date = new Date();
  date.setDate(date.getDate() - Number(soNgay || 0));
  return ngayISO(date);
};

/** `2026-12-20` → `20/12/2026`; rỗng/sai dạng → chuỗi rỗng. */
export const dinhDangNgay = (iso) => {
  const text = String(iso || '');
  if (text.length < 10) return '';
  return `${text.slice(8, 10)}/${text.slice(5, 7)}/${text.slice(0, 4)}`;
};

/**
 * Khoảng ngày của một kỳ thống kê để mở danh sách nhận xét chi tiết.
 * `ky` do SQL trả: `YYYY-MM-DD` (ngày), `YYYY-MM` (tháng), `YYYY` (năm).
 */
export const khoangKy = (nhom, ky) => {
  const text = String(ky || '');
  if (!text) return { tuNgay: '', denNgay: '' };
  if (nhom === 'nam') return { tuNgay: `${text}-01-01`, denNgay: `${text}-12-31` };
  if (nhom === 'thang') {
    const [nam, thang] = text.split('-').map(Number);
    const cuoiThang = new Date(nam, thang, 0);
    return { tuNgay: `${text}-01`, denNgay: ngayISO(cuoiThang) };
  }
  return { tuNgay: text, denNgay: text };
};
