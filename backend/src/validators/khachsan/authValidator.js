// src/validators/khachsan/authValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, checkEmail, checkPhone, checkRequiredText } = require('../common');

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Đăng nhập khách sạn: bắt buộc email + mật khẩu. */
function validateHotelLogin(body = {}) {
  const errors = [];
  checkEmail(errors, 'KS_Email', body.KS_Email, { required: true });
  if (!str(body.password)) {
    errors.push({ field: 'password', message: 'Bắt buộc nhập mật khẩu' });
  }
  if (errors.length) fail(errors);
  return { KS_Email: str(body.KS_Email), password: body.password };
}

/** Đăng ký khách sạn: khớp NOT NULL (ten, hashpass) và CHECK (email, sdt). */
function validateHotelRegister(body = {}) {
  const errors = [];
  checkRequiredText(errors, 'KS_Ten', body.KS_Ten, 50);
  checkEmail(errors, 'KS_Email', body.KS_Email, { required: true });
  checkPhone(errors, 'KS_SDT', body.KS_SDT);
  if (!str(body.password)) {
    errors.push({ field: 'password', message: 'Bắt buộc nhập mật khẩu' });
  }
  if (errors.length) fail(errors);
  return {
    KS_Ten: str(body.KS_Ten),
    KS_Email: str(body.KS_Email),
    KS_SDT: optionalStr(body.KS_SDT),
    password: body.password,
  };
}

/**
 * Cập nhật hồ sơ: cùng ràng buộc với bảng khachsan, mật khẩu là tuỳ chọn.
 * `ks_danhgia` do hệ thống tự tính (UC-KS-DANHGIA-01): client gửi lên cũng bị bỏ qua,
 * chỉ trả về đúng các trường được phép cập nhật.
 */
function validateHotelProfileUpdate(body = {}) {
  const errors = [];
  checkRequiredText(errors, 'KS_Ten', body.KS_Ten, 50);
  checkEmail(errors, 'KS_Email', body.KS_Email);
  checkPhone(errors, 'KS_SDT', body.KS_SDT);
  if (body.password !== undefined && body.password !== null && !str(body.password)) {
    errors.push({ field: 'password', message: 'Mật khẩu không được để trống' });
  }
  if (errors.length) fail(errors);
  const data = {
    KS_Ten: str(body.KS_Ten),
    KS_Email: optionalStr(body.KS_Email),
    KS_SDT: optionalStr(body.KS_SDT),
  };
  if (body.password) data.password = body.password;
  return data;
}

/** Cập nhật địa chỉ: xa_ma là NOT NULL trong bảng dia_chi. */
function validateHotelAddress(body = {}) {
  const errors = [];
  const xaMa = str(body.XA_Ma);
  if (!xaMa) {
    errors.push({ field: 'XA_Ma', message: 'Bắt buộc chọn xã/phường' });
  } else if (xaMa.length > 10) {
    errors.push({ field: 'XA_Ma', message: 'Mã xã không hợp lệ' });
  }
  if (errors.length) fail(errors);
  return {
    DC_MoTa: optionalStr(body.DC_MoTa),
    DC_GPS: optionalStr(body.DC_GPS),
    XA_Ma: xaMa,
  };
}

module.exports = {
  validateHotelLogin,
  validateHotelRegister,
  validateHotelProfileUpdate,
  validateHotelAddress,
};
