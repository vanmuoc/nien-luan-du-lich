// src/utils/dichVuLeTan.js
/**
 * Hàm thuần cho tab "Dịch vụ" của màn lễ tân (UC-KS-CHECKINDV-01).
 * Chỉ đổi nhãn/màu và mô tả dữ liệu BE đã trả — không gọi API, không đọc state
 * (FE-CP-01).
 */

import { formatNgay } from './donDatPhong';

/** Trạng thái **suy ra** của một dòng dịch vụ — khớp hằng số backend. */
export const TRANG_THAI_DV = {
  DA_DUNG: 'DA_DUNG',
  DANG_DUNG: 'DANG_DUNG',
  CHUA_DUNG: 'CHUA_DUNG',
  QUA_GIO: 'QUA_GIO',
};

export const NHAN_TRANG_THAI_DV = {
  [TRANG_THAI_DV.DA_DUNG]: 'Đã dùng đủ',
  [TRANG_THAI_DV.DANG_DUNG]: 'Trong giờ',
  [TRANG_THAI_DV.CHUA_DUNG]: 'Chưa tới giờ',
  [TRANG_THAI_DV.QUA_GIO]: 'Quá giờ',
};

export const LOP_TRANG_THAI_DV = {
  [TRANG_THAI_DV.DA_DUNG]: 'bg-surface-container-high text-on-surface-variant',
  [TRANG_THAI_DV.DANG_DUNG]: 'bg-tertiary-fixed/60 text-on-tertiary-fixed',
  [TRANG_THAI_DV.CHUA_DUNG]: 'bg-secondary-fixed text-on-secondary-fixed-variant',
  [TRANG_THAI_DV.QUA_GIO]: 'bg-error-container text-on-error-container',
};

/** Nút lọc trạng thái, cùng thứ tự BE sắp xếp. */
export const LOC_TRANG_THAI_DV = [
  { value: '', label: 'Tất cả' },
  { value: TRANG_THAI_DV.DANG_DUNG, label: 'Trong giờ' },
  { value: TRANG_THAI_DV.CHUA_DUNG, label: 'Chưa tới giờ' },
  { value: TRANG_THAI_DV.QUA_GIO, label: 'Quá giờ' },
  { value: TRANG_THAI_DV.DA_DUNG, label: 'Đã dùng đủ' },
];

/** Lý do khoá nút **Nhận dịch vụ** — khớp `LY_DO_KHOA_DICH_VU` của backend. */
export const NHAN_LY_DO_KHOA_DV = {
  KHAC_NGAY: 'Chỉ nhận đúng ngày',
  CHUA_TOI: 'Chưa tới giờ phục vụ',
  QUA_GIO: 'Đã quá giờ phục vụ',
  DA_DUNG: 'Đã dùng đủ lượt',
};

/** Khoá một dòng dịch vụ: đơn + dịch vụ + ngày. */
export const khoaDongDv = (item) => `${item?.hdks_ma ?? ''}|${item?.dvks_ma ?? ''}|${item?.ngay ?? ''}`;

/** Dòng đang trong khung phục vụ, đúng ngày và còn lượt mới tick được. */
export const coTheNhanDv = (item) => item?.nhan_duoc === true;

/** Dòng đã nhận ít nhất một lượt trong hôm nay mới huỷ được. */
export const coTheHuyDv = (item) => item?.huy_duoc === true;

/** `2/3` — số lượt đã dùng / tổng lượt đã bán. */
export const moTaSoLuotDv = (item) => `${Number(item?.da_dung ?? 0)}/${Number(item?.so_luot ?? 0)}`;

/** Nhãn trạng thái; payload lạ ⇒ `—`. */
export const nhanTrangThaiDv = (item) => NHAN_TRANG_THAI_DV[item?.trang_thai] || '—';

/** Lớp màu của chip trạng thái. */
export const lopTrangThaiDv = (item) =>
  LOP_TRANG_THAI_DV[item?.trang_thai] || 'bg-surface-container text-on-surface-variant';

/** Lý do chưa nhận được (`null` khi nhận được). */
export const lyDoKhoaDv = (item) =>
  item?.ly_do_khoa ? NHAN_LY_DO_KHOA_DV[item.ly_do_khoa] || 'Chưa nhận được' : '';

/** Số lượt còn lại của dòng. */
export const conLaiDv = (item) => Math.max(0, Number(item?.con_lai ?? 0));

/** Ngày dạng `DD/MM/YYYY` cho tiêu đề và hộp thoại. */
export const moTaNgayDv = (ngay) => formatNgay(ngay);

/**
 * Gom các dòng đã chọn theo **đơn** để mỗi đơn gửi đúng một `POST` (transaction theo đơn).
 *
 * @param {object[]} items
 * @returns {Array<{hdks_ma:string, hdks_tenkhach:string, hdks_sdt:string, dong:object[]}>}
 */
export const gomTheoDonDv = (items = []) => {
  const theoDon = new Map();

  for (const item of items) {
    if (!theoDon.has(item.hdks_ma)) {
      theoDon.set(item.hdks_ma, {
        hdks_ma: item.hdks_ma,
        hdks_tenkhach: item.hdks_tenkhach,
        hdks_sdt: item.hdks_sdt,
        dong: [],
      });
    }
    theoDon.get(item.hdks_ma).dong.push(item);
  }

  return [...theoDon.values()];
};

/**
 * `errors[]` của `POST .../dich-vu/checkin` → câu hiển thị có vị trí dòng:
 * `dong[0].soLuong` ⇒ `DVS0000004 (18/12/2026): Phải nằm trong khoảng 1 - 2`.
 *
 * @param {{message?:string, errors?:Array<{field?:string, message?:string}>}} apiError
 * @param {Array<{dvks_ma:string, ngay:string}>} dong dòng **đúng thứ tự** đã gửi
 */
export const moTaLoiDichVu = (apiError, dong = []) => {
  const ds = Array.isArray(apiError?.errors) ? apiError.errors : [];

  const cau = [];
  for (const item of ds) {
    const field = String(item?.field ?? '');
    const message = String(item?.message ?? '').trim();
    if (!message) continue;

    const khop = /^dong\[(\d+)\]/.exec(field);
    if (khop) {
      const dongLoi = dong[Number(khop[1])];
      const nhan = dongLoi
        ? `${dongLoi.dvks_ma} (${moTaNgayDv(dongLoi.ngay)})`
        : `Dòng thứ ${Number(khop[1]) + 1}`;
      cau.push(`${nhan}: ${message}`);
      continue;
    }

    cau.push(message);
  }

  return cau.length ? cau.join('; ') : apiError?.message || 'Không gửi được yêu cầu';
};
