// src/validators/khachhang/accountValidator.js
const { AppError } = require('../../shared/errors/AppError');
const {
  str,
  optionalStr,
  checkPhone,
  checkRequiredText,
  readBoolean,
  readDate,
} = require('../common');

const TEN_MAX = 50; // khachhang.kh_ten varchar(50)
const PASSWORD_MIN = 8;
const PASSWORD_MAX_BYTES = 72; // bcrypt cắt ngầm quá 72 byte
const XA_MA_MAX = 10; // dia_chi.xa_ma varchar(10)

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Mật khẩu giữ nguyên (không trim): khoảng trắng đầu/cuối là một phần mật khẩu. */
function readPassword(value) {
  return typeof value === 'string' ? value : '';
}

/**
 * Cập nhật hồ sơ khách hàng (PUT: thay cả 4 trường được phép sửa).
 * Chỉ kiểm đúng ràng buộc đang có trong DB: `kh_ten` NOT NULL/50,
 * `kh_sdt` CHECK 9-14, `kh_gioitinh` boolean, `kh_ngaysinh` date.
 */
function validateCustomerProfileUpdate(body = {}) {
  const errors = [];

  checkRequiredText(errors, 'KH_Ten', body.KH_Ten, TEN_MAX);
  checkPhone(errors, 'KH_SDT', body.KH_SDT);

  // '' hoặc null = "chưa cung cấp" (cột cho phép NULL)
  let gioiTinh = null;
  const rawGioiTinh = body.KH_GioiTinh;
  if (rawGioiTinh !== undefined && rawGioiTinh !== null && rawGioiTinh !== '') {
    gioiTinh = readBoolean(errors, 'KH_GioiTinh', rawGioiTinh) ?? null;
  }

  const ngaySinh = readDate(errors, 'KH_NgaySinh', body.KH_NgaySinh) ?? null;

  if (errors.length) fail(errors);

  return {
    KH_Ten: str(body.KH_Ten),
    KH_SDT: optionalStr(body.KH_SDT),
    KH_GioiTinh: gioiTinh,
    KH_NgaySinh: ngaySinh,
  };
}

/**
 * Đổi mật khẩu: mật khẩu hiện tại + mật khẩu mới.
 * Không áp quy tắc "mới phải khác cũ" vì DB không có ràng buộc này.
 */
function validateCustomerPasswordUpdate(body = {}) {
  const errors = [];

  const currentPassword = readPassword(body.currentPassword);
  if (!currentPassword) {
    errors.push({ field: 'currentPassword', message: 'Bắt buộc nhập mật khẩu hiện tại' });
  }

  const newPassword = readPassword(body.newPassword);
  if (!newPassword) {
    errors.push({ field: 'newPassword', message: 'Bắt buộc nhập mật khẩu mới' });
  } else if (newPassword.length < PASSWORD_MIN) {
    errors.push({ field: 'newPassword', message: `Mật khẩu mới tối thiểu ${PASSWORD_MIN} ký tự` });
  } else if (Buffer.byteLength(newPassword, 'utf8') > PASSWORD_MAX_BYTES) {
    errors.push({ field: 'newPassword', message: `Mật khẩu tối đa ${PASSWORD_MAX_BYTES} byte` });
  }

  if (errors.length) fail(errors);
  return { currentPassword, newPassword };
}

/**
 * Cập nhật địa chỉ khách hàng. `dia_chi.xa_ma` là NOT NULL nên bắt buộc chọn xã;
 * `dc_mota`/`dc_gps` cho phép NULL.
 */
function validateCustomerAddress(body = {}) {
  const errors = [];

  const xaMa = str(body.XA_Ma);
  if (!xaMa) {
    errors.push({ field: 'XA_Ma', message: 'Bắt buộc chọn xã/phường' });
  } else if (xaMa.length > XA_MA_MAX) {
    errors.push({ field: 'XA_Ma', message: 'Mã xã không hợp lệ' });
  }

  if (errors.length) fail(errors);

  return {
    XA_Ma: xaMa,
    DC_MoTa: optionalStr(body.DC_MoTa),
    DC_GPS: optionalStr(body.DC_GPS),
  };
}

module.exports = {
  validateCustomerProfileUpdate,
  validateCustomerPasswordUpdate,
  validateCustomerAddress,
  TEN_MAX,
  PASSWORD_MIN,
  XA_MA_MAX,
};
