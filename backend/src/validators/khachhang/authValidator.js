// src/validators/khachhang/authValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { EMAIL_RE, str, optionalStr, checkPhone } = require('../common');

const EMAIL_MAX = 100; // khachhang.kh_email varchar(100)
const TEN_MAX = 50; // khachhang.kh_ten varchar(50)
const PASSWORD_MIN = 8;
const PASSWORD_MAX_BYTES = 72; // bcrypt cắt ngầm quá 72 byte

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Email luôn trim + lowercase để `A@x.com` và `a@x.com` là một tài khoản. */
function normalizeEmail(value) {
  return str(value).toLowerCase();
}

/** Mật khẩu giữ nguyên (không trim): khoảng trắng đầu/cuối là một phần mật khẩu. */
function readPassword(value) {
  return typeof value === 'string' ? value : '';
}

/**
 * Đăng ký khách hàng: tên + email + mật khẩu bắt buộc, số điện thoại tuỳ chọn.
 * Chỉ kiểm đúng ràng buộc đang có trong DB (NOT NULL / CHECK / độ dài cột).
 */
function validateCustomerRegister(body = {}) {
  const errors = [];

  const ten = str(body.KH_Ten);
  if (!ten) {
    errors.push({ field: 'KH_Ten', message: 'Bắt buộc nhập họ tên' });
  } else if (ten.length > TEN_MAX) {
    errors.push({ field: 'KH_Ten', message: `Họ tên tối đa ${TEN_MAX} ký tự` });
  }

  const email = normalizeEmail(body.KH_Email);
  if (!email) {
    errors.push({ field: 'KH_Email', message: 'Bắt buộc nhập email' });
  } else if (email.length > EMAIL_MAX) {
    errors.push({ field: 'KH_Email', message: `Email tối đa ${EMAIL_MAX} ký tự` });
  } else if (!EMAIL_RE.test(email)) {
    errors.push({ field: 'KH_Email', message: 'Email không đúng định dạng' });
  }

  checkPhone(errors, 'KH_SDT', body.KH_SDT);

  const password = readPassword(body.password);
  if (!password) {
    errors.push({ field: 'password', message: 'Bắt buộc nhập mật khẩu' });
  } else if (password.length < PASSWORD_MIN) {
    errors.push({ field: 'password', message: `Mật khẩu tối thiểu ${PASSWORD_MIN} ký tự` });
  } else if (Buffer.byteLength(password, 'utf8') > PASSWORD_MAX_BYTES) {
    errors.push({ field: 'password', message: `Mật khẩu tối đa ${PASSWORD_MAX_BYTES} byte` });
  }

  if (errors.length) fail(errors);

  return {
    KH_Ten: ten,
    KH_Email: email,
    KH_SDT: optionalStr(body.KH_SDT),
    password,
  };
}

/**
 * Đăng nhập khách hàng: email + mật khẩu.
 * Không áp mức tối thiểu 8 ký tự khi đăng nhập (chỉ cần không rỗng).
 */
function validateCustomerLogin(body = {}) {
  const errors = [];

  const email = normalizeEmail(body.KH_Email);
  if (!email) {
    errors.push({ field: 'KH_Email', message: 'Bắt buộc nhập email' });
  } else if (email.length > EMAIL_MAX) {
    errors.push({ field: 'KH_Email', message: `Email tối đa ${EMAIL_MAX} ký tự` });
  }

  const password = readPassword(body.password);
  if (!password) {
    errors.push({ field: 'password', message: 'Bắt buộc nhập mật khẩu' });
  }

  if (errors.length) fail(errors);
  return { KH_Email: email, password };
}

module.exports = {
  validateCustomerRegister,
  validateCustomerLogin,
  EMAIL_MAX,
  TEN_MAX,
  PASSWORD_MIN,
};
