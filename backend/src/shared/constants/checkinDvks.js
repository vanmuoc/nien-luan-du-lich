// src/shared/constants/checkinDvks.js
/**
 * Hằng số cho màn "Lễ tân - nhận dịch vụ" (UC-KS-CHECKINDV-01, §7.19 `DVCI-01..DVCI-10`).
 *
 * Một **lượt** = một dòng `checkin_dvks` (một khách đã dùng một lần dịch vụ). Một dòng
 * `chitiethd_dvks` có `cthd_dvks_soluong` lượt đã bán, nên tối đa bằng số đó.
 */

/** Số dòng dịch vụ tối đa của **một lượt** nhận (một request). */
const DVCI_SO_DONG_TOI_DA = 20;

/** Trần số lượt nhận cho một dòng trong **một lượt** — chặn dữ liệu rác từ client. */
const DVCI_SO_LUOT_TOI_DA = 1000;

/** Ghi chú của một lượt nhận (áp cho mọi dòng trong cùng lượt). */
const DVCI_GHI_CHU_TOI_DA = 500;

/** Cửa sổ ngày xem của màn lễ tân dịch vụ: hôm qua .. hôm nay + 30. */
const DVCI_SO_NGAY_TRUOC = 1;
const DVCI_SO_NGAY_SAU = 30;

/**
 * Trạng thái **suy ra** của một dòng dịch vụ trong ngày đang xem (không lưu CSDL —
 * `DVCI-05`). Tính **trong SQL** để lọc/sắp xếp/phân trang dùng đúng một nguồn.
 *
 * - `DA_DUNG`: đã dùng đủ `so_luot`.
 * - `CHUA_DUNG`: giờ server còn trước khung phục vụ.
 * - `QUA_GIO`: giờ server đã bằng/quá giờ kết thúc mà chưa dùng đủ.
 * - `DANG_DUNG`: đang trong khung phục vụ và còn lượt.
 */
const TRANG_THAI_DICH_VU = {
  DA_DUNG: 'DA_DUNG',
  DANG_DUNG: 'DANG_DUNG',
  CHUA_DUNG: 'CHUA_DUNG',
  QUA_GIO: 'QUA_GIO',
};

/** Lý do khoá nút **Nhận dịch vụ** — chỉ để hiển thị (`DVCI-06`). */
const LY_DO_KHOA_DICH_VU = {
  KHAC_NGAY: 'KHAC_NGAY',
  CHUA_TOI: 'CHUA_TOI',
  QUA_GIO: 'QUA_GIO',
  DA_DUNG: 'DA_DUNG',
};

module.exports = {
  DVCI_SO_DONG_TOI_DA,
  DVCI_SO_LUOT_TOI_DA,
  DVCI_GHI_CHU_TOI_DA,
  DVCI_SO_NGAY_TRUOC,
  DVCI_SO_NGAY_SAU,
  TRANG_THAI_DICH_VU,
  LY_DO_KHOA_DICH_VU,
};
