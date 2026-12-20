// src/shared/utils/tonPhong.js
/**
 * Tồn phòng theo ngày (UC-KH-DATPHONG-03).
 *
 * Quy ước chốt 16/12/2026 (migration `013_dat_phong.sql`):
 * - Bảng `phong_ton_ngay` lưu **số đã bán** (`ptn_daban`) chứ không lưu số còn lại.
 * - Trần bán của một (phòng, khung giờ, ngày) là `gia_phong.so_luong` của **dòng giá phủ
 *   ngày đó** (chọn giống `chonGia` trong `lichGiaCongKhai.js`); không có dòng ⇒ 1.
 * - `còn lại = GREATEST(trần - đã bán, 0)`.
 * - **Trần bán thực tế** còn bị kẹp bởi **số phòng vật lý** của nhóm (`tranBanThucTe`):
 *   bảng giá khai 11 suất nhưng nhóm chỉ có 10 phòng vật lý thì chỉ bán được 10.
 *   Không kẹp thì khách chọn 11 sẽ chết ở bước gán phòng vật lý (`TON-05`/`TON-04`).
 *
 * Nhờ vậy khách sạn tăng/giảm `so_luong` thì tồn tự đúng, không phải sửa tay; khai vượt
 * số phòng vật lý cũng không làm khách gặp lỗi (chỉ còn cảnh báo `LOI_CAU_HINH` bên màn
 * tra cứu của khách sạn).
 *
 * `trangThaiO` (thêm 16/12/2026) là quy tắc trạng thái **một ô phòng vật lý × khung giờ**
 * cho màn tra cứu của khách sạn (UC-KS-TRACUU-01, TON-13) — cùng nguồn với tồn ở trên
 * để màn tra cứu và luồng đặt phòng không lệch nhau.
 *
 * Chốt 20/12/2026 (`VH-09`): vô hiệu là trạng thái **của ô**, nên cả `tranBanThucTe` (tham số
 * `soPhongMoBan`) và `trangThaiO` (cờ `voHieu`) đều nhận số liệu **theo đúng khung giờ**, không
 * còn một con số dùng chung cho mọi khung giờ của phòng.
 */

const { TRANG_THAI_O, TRANG_THAI_NHAN } = require('../constants/traCuuPhong');
const { CI_QUA_GIO_PHUT } = require('../constants/checkin');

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
 * Trần bán **thực tế** của một (phòng bán, khung giờ, ngày).
 *
 * `min(trần khai trong dòng giá, số phòng vật lý **đang mở bán**)`. Dùng ở cả hai phía:
 * - màn khách (`phongCongKhaiService`) để tính `con_lai` khách thấy;
 * - lúc tạo đơn (`datPhongService`) để chặn tồn — nếu chỉ kẹp lúc hiển thị thì hai đơn
 *   cộng lại vẫn bán vượt số phòng vật lý.
 *
 * Chốt 20/12/2026 (`VH-05`): tách **ba** con số —
 * - `tổng phòng vật lý`: chỉ để phát hiện `LOI_CAU_HINH` (`trangThaiO`);
 * - `số phòng mở bán` (không bị vô hiệu): kẹp trần bán;
 * - `trần thực tế = min(trần khai, số phòng mở bán)`.
 *
 * Truyền `tongSoPhongVatLy` để phân biệt "chưa xác định được số phòng" (dữ liệu cũ ⇒ giữ
 * trần khai) với "có phòng nhưng **tất cả** đang vô hiệu" (⇒ trần 0, hết phòng).
 *
 * @param {number|string|null|undefined} tranKhai `gia_phong.so_luong`
 * @param {number|null|undefined} soPhongMoBan số phòng vật lý đang mở bán của nhóm
 * @param {number|null|undefined} [tongSoPhongVatLy] tổng số phòng vật lý của nhóm
 * @returns {number} số nguyên không âm
 */
function tranBanThucTe(tranKhai, soPhongMoBan, tongSoPhongVatLy = null) {
  const tran = tranPhong(tranKhai);
  const moBan = Math.max(0, Math.trunc(Number(soPhongMoBan) || 0));

  if (tongSoPhongVatLy !== null && tongSoPhongVatLy !== undefined) {
    const tong = Math.trunc(Number(tongSoPhongVatLy) || 0);
    // Chưa xác định được số phòng vật lý (dữ liệu cũ) ⇒ giữ trần khai.
    if (tong <= 0) return tran;
    return Math.min(tran, moBan);
  }

  if (moBan <= 0) return tran;
  return Math.min(tran, moBan);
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

/**
 * Trạng thái một ô **phòng vật lý × khung giờ** của ngày đang xem — TON-13, `VH-05`.
 *
 * Thứ tự ưu tiên:
 * 1. Ô đã có dòng gán (`phong_da_dat`) ⇒ `DA_BAN` nếu đơn đã trả tiền, ngược lại `GIU_CHO`.
 * 2. Ô (phòng, khung giờ) đang vô hiệu — kể cả kế thừa phòng đại diện ⇒ `VO_HIEU` (`VH-09`).
 * 3. Phòng bán được chưa được duyệt ⇒ `KHONG_BAN` (lưới vẫn hiện để khách sạn thấy).
 * 4. Ngày không có dòng giá / trần 0 ⇒ `KHONG_BAN`.
 * 5. Trần **lớn hơn tổng** số phòng vật lý ⇒ `LOI_CAU_HINH` (TON-05, chặn bán). So với
 *    **tổng** phòng vật lý, không so với số đang mở bán — nếu không, vô hiệu bớt phòng sẽ
 *    báo lỗi cấu hình oan (`VH-05`).
 * 6. Còn lại ⇒ `TRONG`.
 *
 * @param {{coDon?:boolean, daThanhToan?:boolean, daDuyet?:boolean, voHieu?:boolean,
 *   tran:number|string|null, soPhongVatLy?:number|null, soPhongMoBan?:number|null}} input
 * @returns {string} một giá trị của `TRANG_THAI_O`
 */
function trangThaiO({
  coDon = false,
  daThanhToan = false,
  daDuyet = true,
  voHieu = false,
  tran = null,
  soPhongVatLy = 1,
  soPhongMoBan = null,
} = {}) {
  if (coDon) return daThanhToan ? TRANG_THAI_O.DA_BAN : TRANG_THAI_O.GIU_CHO;
  if (voHieu) return TRANG_THAI_O.VO_HIEU;
  if (!daDuyet) return TRANG_THAI_O.KHONG_BAN;

  // `null` = ngày đó không có dòng giá phủ (hoặc giá <= 0) ⇒ không bán được.
  if (tran === null || tran === undefined) return TRANG_THAI_O.KHONG_BAN;

  const toiDa = tranPhong(tran);
  if (toiDa <= 0) return TRANG_THAI_O.KHONG_BAN;

  const soPhong = Math.max(1, Math.trunc(Number(soPhongVatLy) || 1));
  if (toiDa > soPhong) return TRANG_THAI_O.LOI_CAU_HINH;

  // Có phòng vật lý nhưng tất cả đang vô hiệu ⇒ không còn suất nào để bán.
  if (soPhongMoBan !== null && soPhongMoBan !== undefined) {
    const moBan = Math.max(0, Math.trunc(Number(soPhongMoBan) || 0));
    if (moBan <= 0) return TRANG_THAI_O.KHONG_BAN;
  }

  return TRANG_THAI_O.TRONG;
}

/** Mốc thời gian (Date hoặc chuỗi `timestamp`) → `Date`; sai ⇒ `null`. */
function mocThoiGian(value) {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (!value) return null;
  const date = new Date(String(value).replace(' ', 'T'));
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Trạng thái **nhận phòng** của một ô đã bán — TON-21.
 *
 * Thứ tự ưu tiên: đã trả (`cko_luc`) → đang ở (`cki_luc`) → quá giờ chưa tới
 * (đã quá `CI_QUA_GIO_PHUT` phút sau giờ vào) → chờ nhận. Dùng **giờ server**
 * (`bayGio`) để màn tra cứu và màn lễ tân không lệch nhau (`CI-06`, `CI-07`).
 *
 * @param {{checkinLuc?: Date|string|null, checkoutLuc?: Date|string|null,
 *   batDau?: Date|string|null}} input
 * @param {Date} [bayGio] giờ server
 * @returns {string} một giá trị của `TRANG_THAI_NHAN`
 */
function trangThaiNhan({ checkinLuc = null, checkoutLuc = null, batDau = null } = {}, bayGio = new Date()) {
  if (mocThoiGian(checkoutLuc)) return TRANG_THAI_NHAN.DA_TRA;
  if (mocThoiGian(checkinLuc)) return TRANG_THAI_NHAN.DANG_O;

  const lucVao = mocThoiGian(batDau);
  const now = mocThoiGian(bayGio) || new Date();
  if (lucVao && lucVao.getTime() + CI_QUA_GIO_PHUT * 60 * 1000 < now.getTime()) {
    return TRANG_THAI_NHAN.QUA_GIO;
  }

  return TRANG_THAI_NHAN.CHUA_NHAN;
}

/**
 * Số phút **quá giờ chưa tới** (đã trừ `CI_QUA_GIO_PHUT`); `0` khi chưa quá.
 * Chỉ để hiển thị nhãn “Quá giờ N phút”, không dùng để chặn (`CI-07`).
 */
function phutQuaGio(batDau, bayGio = new Date()) {
  const lucVao = mocThoiGian(batDau);
  const now = mocThoiGian(bayGio) || new Date();
  if (!lucVao) return 0;

  const phut = Math.floor(
    (now.getTime() - lucVao.getTime()) / 60000 - CI_QUA_GIO_PHUT
  );
  return Math.max(0, phut);
}

module.exports = {
  tranPhong,
  tranBanThucTe,
  conLaiPhong,
  trangThaiO,
  trangThaiNhan,
  phutQuaGio,
  TRAN_MAC_DINH,
};
