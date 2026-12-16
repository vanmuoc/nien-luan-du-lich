// src/shared/utils/tonPhong.js
/**
 * Tồn phòng theo ngày (UC-KH-DATPHONG-03).
 *
 * Quy ước chốt 16/12/2026 (migration `013_dat_phong.sql`):
 * - Bảng `phong_ton_ngay` lưu **số đã bán** (`ptn_daban`) chứ không lưu số còn lại.
 * - Trần bán của một (phòng, khung giờ, ngày) là `gia_phong.so_luong` của **dòng giá phủ
 *   ngày đó** (chọn giống `chonGia` trong `lichGiaCongKhai.js`); không có dòng ⇒ 1.
 * - `còn lại = GREATEST(trần - đã bán, 0)`.
 *
 * Nhờ vậy khách sạn tăng/giảm `so_luong` thì tồn tự đúng, không phải sửa tay.
 */

/** Trần mặc định khi dòng giá không khai báo `so_luong`. */
const TRAN_MAC_DINH = 1;

/**
 * Trần bán của một dòng giá.
 * `null`/rỗng/không phải số ⇒ 1 (dữ liệu cũ chưa có cột); `0` ⇒ 0 (không bán được).
 *
 * @param {number|string|null|undefined} soLuong
 * @returns {number} số nguyên không âm
 */
function tranPhong(soLuong) {
  if (soLuong === null || soLuong === undefined || soLuong === '') return TRAN_MAC_DINH;
  const so = Number(soLuong);
  if (!Number.isFinite(so)) return TRAN_MAC_DINH;
  return Math.max(0, Math.trunc(so));
}

/**
 * Số phòng còn lại của một (phòng, khung giờ, ngày).
 * Thiếu dòng tồn ⇒ chưa bán suất nào (`daBan` truyền 0).
 *
 * @param {{tran:number|string|null, daBan?:number|string|null}} input
 * @returns {number} 0..trần
 */
function conLaiPhong({ tran, daBan } = {}) {
  const toiDa = tranPhong(tran);
  const daBanSo = Math.max(0, Math.trunc(Number(daBan) || 0));
  return Math.max(toiDa - daBanSo, 0);
}

module.exports = { tranPhong, conLaiPhong, TRAN_MAC_DINH };
