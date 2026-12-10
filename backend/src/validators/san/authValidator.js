// src/validators/san/authValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, checkEmail, checkPhone, checkRequiredText } = require('../common');

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Đăng nhập admin: bắt buộc email + mật khẩu. */
function validateAdminLogin(body = {}) {
  const errors = [];
  checkEmail(errors, 'STMDTL_Email', body.STMDTL_Email, { required: true });
  if (!str(body.password)) {
    errors.push({ field: 'password', message: 'Bắt buộc nhập mật khẩu' });
  }
  if (errors.length) fail(errors);
  return { STMDTL_Email: str(body.STMDTL_Email), password: body.password };
}

/** Đăng ký admin: khớp NOT NULL (ten, hashpass) và CHECK (email, sdt). */
function validateAdminRegister(body = {}) {
  const errors = [];
  checkRequiredText(errors, 'STMDTL_Ten', body.STMDTL_Ten, 50);
  checkEmail(errors, 'STMDTL_Email', body.STMDTL_Email, { required: true });
  checkPhone(errors, 'STMDTL_SDT', body.STMDTL_SDT);
  if (!str(body.password)) {
    errors.push({ field: 'password', message: 'Bắt buộc nhập mật khẩu' });
  }
  if (errors.length) fail(errors);
  return {
    STMDTL_Ten: str(body.STMDTL_Ten),
    STMDTL_Email: str(body.STMDTL_Email),
    STMDTL_SDT: optionalStr(body.STMDTL_SDT),
    password: body.password,
  };
}

module.exports = { validateAdminLogin, validateAdminRegister };
