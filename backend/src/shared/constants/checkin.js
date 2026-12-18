// src/shared/constants/checkin.js
/**
 * Hằng số dùng chung cho màn "Lễ tân - nhận phòng / trả phòng"
 * (UC-KS-CHECKIN-01, UC-KS-TRAPHONG-01, §7.19 CI-01..CI-25).
 *
 * Gom về một nơi để model (SQL), service, validator và giao diện không lệch nhau.
 */

/** Số phút sau giờ nhận phòng (`kg_checkin`) thì coi là "quá giờ chưa tới" (CI-07). */
const CI_QUA_GIO_PHUT = 30;

/** Số khách thực tế của một suất: 1..20 (vượt sức chứa chỉ cảnh báo - CI-09). */
const CI_SO_KHACH_MAC_DINH = 1;
const CI_SO_KHACH_TOI_DA = 20;

/**
 * Khai báo khách lưu trú của một suất (CI-21, CI-22):
 * mỗi khách đủ 7 trường bắt buộc, cùng giới hạn độ dài với cột trong `checkin_khach`.
 */
const CI_HOTEN_TOI_DA = 50;
const CI_GIAYTO_TOI_DA = 20;
const CI_QUOCTICH_TOI_DA = 50;
const CI_DIACHI_TOI_DA = 200;
const CI_QUOCTICH_MAC_DINH = 'Việt Nam';

/** Loại giấy tờ của khách lưu trú — khớp CHECK `ckk_loaigiayto`. */
const LOAI_GIAY_TO = {
  CCCD: 'CCCD',
  HOCHIEU: 'HOCHIEU',
  KHAC: 'KHAC',
};

/** Giới tính của khách lưu trú — khớp CHECK `ckk_gioitinh`. */
const GIOI_TINH = {
  NAM: 'NAM',
  NU: 'NU',
  KHAC: 'KHAC',
};

/** Ghi chú của một lượt nhận phòng (áp cho mọi suất lưu cùng lượt). */
const CI_GHI_CHU_TOI_DA = 500;

/** Số suất tối đa lưu trong một lượt (một dòng đơn hiếm khi quá con số này). */
const CI_SO_SUAT_TOI_DA = 20;

/** Cửa sổ ngày của màn lễ tân: xem lại hôm qua (suất qua đêm) .. 30 ngày tới. */
const CI_SO_NGAY_TRUOC = 1;
const CI_SO_NGAY_SAU = 30;

/** Chu kỳ tự làm mới danh sách, tính bằng giây (FE dùng lại cùng con số - CI-11). */
const CI_CHU_KY_LAM_MOI_GIAY = 20;

/**
 * Trạng thái **suy ra** của một suất trong ngày đang xem (không lưu CSDL - CI-06, CI-17).
 * Thứ tự khai báo cũng là thứ tự ưu tiên hiển thị khi lọc "tất cả".
 */
const TRANG_THAI_SUAT = {
  DA_TRA: 'DA_TRA',
  QUA_GIO: 'QUA_GIO',
  CHO_NHAN: 'CHO_NHAN',
  GIU_CHO: 'GIU_CHO',
  DANG_O: 'DANG_O',
};

/**
 * Mã cảnh báo trả kèm suất — chỉ để hiển thị, không chặn (CI-09, CI-18).
 * `TRE_GIO` = suất còn đang ở mà đã quá giờ trả (`kg_checkout`), kèm số phút trễ.
 */
const CANH_BAO_SUAT = {
  SOM_GIO: 'SOM_GIO',
  QUA_GIO: 'QUA_GIO',
  VUOT_SUC_CHUA: 'VUOT_SUC_CHUA',
  TRE_GIO: 'TRE_GIO',
};

module.exports = {
  CI_QUA_GIO_PHUT,
  CI_SO_KHACH_MAC_DINH,
  CI_SO_KHACH_TOI_DA,
  CI_HOTEN_TOI_DA,
  CI_GIAYTO_TOI_DA,
  CI_QUOCTICH_TOI_DA,
  CI_DIACHI_TOI_DA,
  CI_QUOCTICH_MAC_DINH,
  LOAI_GIAY_TO,
  GIOI_TINH,
  CI_GHI_CHU_TOI_DA,
  CI_SO_SUAT_TOI_DA,
  CI_SO_NGAY_TRUOC,
  CI_SO_NGAY_SAU,
  CI_CHU_KY_LAM_MOI_GIAY,
  TRANG_THAI_SUAT,
  CANH_BAO_SUAT,
};
