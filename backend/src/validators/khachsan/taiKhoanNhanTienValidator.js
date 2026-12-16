// src/validators/khachsan/taiKhoanNhanTienValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { parsePaging } = require('../../shared/utils/paging');
const { str, optionalStr, checkRequiredText, readBoolean } = require('../common');

/**
 * Tài khoản ngân hàng nhận tiền của khách sạn (UC-KS-TAIKHOAN-02).
 *
 * Ràng buộc bám đúng CSDL đang có, không chặt hơn:
 * - `nhg_ma` varchar(10) — mã ngân hàng do sàn quản lý.
 * - `ttnt_ks_sotaikhoan` varchar(19) + CHECK `^[0-9A-Za-z]{6,19}$`.
 * - `ttnt_ks_chutaikhoan` varchar(80), cho phép rỗng.
 * - `ttnt_ks_webhook_secret` text — chuỗi do SePay sinh, người dùng dán vào
 *   (`PUT /:nhgMa/secret`), không tự sinh phía server.
 */

const SO_TAI_KHOAN_RE = /^[0-9A-Za-z]{6,19}$/;
const MAX_SO_TAI_KHOAN = 19;
const MAX_CHU_TAI_KHOAN = 80;
const MA_RE = /^[A-Za-z0-9_]{1,10}$/;

/** Webhook secret do SePay sinh và người dùng dán vào — không có định dạng cố định. */
const MIN_SECRET = 8;
const MAX_SECRET = 255;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** `:nhgMa` trên URL. */
function validateNhgMa(raw) {
  const ma = str(raw);
  if (!MA_RE.test(ma)) {
    fail([{ field: 'nhgMa', message: 'Mã ngân hàng không hợp lệ' }]);
  }
  return ma;
}

/** `:ksMa` trên URL webhook. */
function validateKsMa(raw) {
  const ma = str(raw);
  if (!MA_RE.test(ma)) {
    fail([{ field: 'ksMa', message: 'Mã khách sạn không hợp lệ' }]);
  }
  return ma;
}

/** Danh sách: chỉ phân trang phía server (FE-PAG-04). */
function validateTaiKhoanNhanTienQuery(query = {}) {
  return parsePaging(query);
}

/**
 * Body thêm/sửa. `nhg_ma` chỉ nhận khi thêm (khoá chính một phần, không đổi được).
 *
 * @param {object} body
 * @param {{coNganHang?: boolean}} [options] `coNganHang = false` khi sửa
 */
function readTaiKhoan(body = {}, { coNganHang = true } = {}) {
  const errors = [];

  const nhgMa = coNganHang ? str(body.nhg_ma ?? body.nhgMa) : '';
  if (coNganHang && !MA_RE.test(nhgMa)) {
    errors.push({ field: 'nhg_ma', message: 'Bắt buộc chọn ngân hàng' });
  }

  const soTaiKhoan = str(body.sotaikhoan ?? body.ttnt_ks_sotaikhoan);
  if (!soTaiKhoan) {
    errors.push({ field: 'sotaikhoan', message: 'Bắt buộc nhập số tài khoản' });
  } else if (soTaiKhoan.length > MAX_SO_TAI_KHOAN) {
    errors.push({ field: 'sotaikhoan', message: `Số tài khoản tối đa ${MAX_SO_TAI_KHOAN} ký tự` });
  } else if (!SO_TAI_KHOAN_RE.test(soTaiKhoan)) {
    errors.push({
      field: 'sotaikhoan',
      message: 'Số tài khoản chỉ gồm chữ và số, dài 6-19 ký tự (không dấu cách)',
    });
  }

  const chuTaiKhoan = optionalStr(body.chutaikhoan ?? body.ttnt_ks_chutaikhoan);
  if (chuTaiKhoan) checkRequiredText(errors, 'chutaikhoan', chuTaiKhoan, MAX_CHU_TAI_KHOAN);

  const macDinh = readBoolean(errors, 'macdinh', body.macdinh);

  if (errors.length) fail(errors);

  return {
    ...(coNganHang ? { nhg_ma: nhgMa } : {}),
    sotaikhoan: soTaiKhoan,
    chutaikhoan: chuTaiKhoan,
    ...(macDinh === undefined ? {} : { macdinh: macDinh }),
  };
}

/** POST — thêm tài khoản nhận tiền. */
function validateTaiKhoanNhanTienCreate(body = {}) {
  return readTaiKhoan(body, { coNganHang: true });
}

/** PUT — sửa số tài khoản / chủ tài khoản, có thể bật làm mặc định. */
function validateTaiKhoanNhanTienUpdate(body = {}) {
  return readTaiKhoan(body, { coNganHang: false });
}

/**
 * PUT `/:nhgMa/secret` — lưu **secret do SePay sinh** (người dùng dán vào).
 *
 * SePay không quy định độ dài/định dạng cho Secret Key, nên chỉ chặn thứ chắc chắn
 * sai: rỗng, quá ngắn (nhiều khả năng dán thiếu), có khoảng trắng ở giữa (dán kèm
 * xuống dòng) hoặc dài quá cột lưu.
 */
function validateWebhookSecretBody(body = {}) {
  const secret = str(body.secret ?? body.webhook_secret);
  const errors = [];

  if (!secret) {
    errors.push({ field: 'secret', message: 'Bắt buộc nhập webhook secret' });
  } else if (/\s/.test(secret)) {
    errors.push({ field: 'secret', message: 'Webhook secret không được chứa khoảng trắng' });
  } else if (secret.length < MIN_SECRET) {
    errors.push({
      field: 'secret',
      message: `Webhook secret phải dài ít nhất ${MIN_SECRET} ký tự`,
    });
  } else if (secret.length > MAX_SECRET) {
    errors.push({ field: 'secret', message: `Webhook secret tối đa ${MAX_SECRET} ký tự` });
  }

  if (errors.length) fail(errors);
  return { secret };
}

module.exports = {
  validateNhgMa,
  validateKsMa,
  validateTaiKhoanNhanTienQuery,
  validateTaiKhoanNhanTienCreate,
  validateTaiKhoanNhanTienUpdate,
  validateWebhookSecretBody,
  SO_TAI_KHOAN_RE,
  MAX_SO_TAI_KHOAN,
  MAX_CHU_TAI_KHOAN,
  MIN_SECRET,
  MAX_SECRET,
};
