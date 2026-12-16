// src/validators/san/taiKhoanNhanTienSanValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { parsePaging } = require('../../shared/utils/paging');
const { str, optionalStr, checkRequiredText, readBoolean } = require('../common');
const {
  validateNhgMa,
  validateWebhookSecretBody,
} = require('../khachsan/taiKhoanNhanTienValidator');

/**
 * Tài khoản ngân hàng **nhận phí sàn** của sàn thương mại điện tử
 * (UC-ADM-PHISAN-01) — cùng luồng QR + webhook SePay như tài khoản của khách sạn.
 *
 * Ràng buộc bám đúng CSDL đang có của `thongtinnhantien_stmdtdl`, **không** dùng lại
 * validator của khách sạn vì cột bên này hẹp hơn:
 * - `ttnt_stmdtl_sotaikhoan` varchar(15) + CHECK `chk_ttnt_stmdtl_stk` `^[0-9]{6,15}$`
 *   (chỉ **chữ số**, tối đa 15) — khác `ttnt_ks_sotaikhoan` (19 ký tự chữ + số).
 * - `ttnt_stmdtl_chutaikhoan` varchar(80), cho phép rỗng.
 * - `ttnt_stmdtl_webhook_secret` varchar(255): chuỗi do SePay sinh, người dùng dán vào
 *   ⇒ dùng chung `validateWebhookSecretBody` (8–255 ký tự, không khoảng trắng).
 */

const SO_TAI_KHOAN_RE = /^[0-9]{6,15}$/;
const MAX_SO_TAI_KHOAN = 15;
const MAX_CHU_TAI_KHOAN = 80;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Danh sách: chỉ phân trang phía server (FE-PAG-04). */
function validateTaiKhoanNhanTienSanQuery(query = {}) {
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

  let nhgMa = '';
  if (coNganHang) {
    const raw = str(body.nhg_ma ?? body.nhgMa);
    if (!/^[A-Za-z0-9_]{1,10}$/.test(raw)) {
      errors.push({ field: 'nhg_ma', message: 'Bắt buộc chọn ngân hàng' });
    }
    nhgMa = raw;
  }

  const soTaiKhoan = str(body.sotaikhoan ?? body.ttnt_stmdtl_sotaikhoan);
  if (!soTaiKhoan) {
    errors.push({ field: 'sotaikhoan', message: 'Bắt buộc nhập số tài khoản' });
  } else if (soTaiKhoan.length > MAX_SO_TAI_KHOAN) {
    errors.push({
      field: 'sotaikhoan',
      message: `Số tài khoản tối đa ${MAX_SO_TAI_KHOAN} chữ số`,
    });
  } else if (!SO_TAI_KHOAN_RE.test(soTaiKhoan)) {
    errors.push({
      field: 'sotaikhoan',
      message: 'Số tài khoản chỉ gồm chữ số, dài 6-15 ký tự (không dấu cách)',
    });
  }

  const chuTaiKhoan = optionalStr(body.chutaikhoan ?? body.ttnt_stmdtl_chutaikhoan);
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

/** POST — thêm tài khoản nhận phí sàn. */
function validateTaiKhoanNhanTienSanCreate(body = {}) {
  return readTaiKhoan(body, { coNganHang: true });
}

/** PUT — sửa số tài khoản / chủ tài khoản, có thể bật làm mặc định. */
function validateTaiKhoanNhanTienSanUpdate(body = {}) {
  return readTaiKhoan(body, { coNganHang: false });
}

module.exports = {
  validateNhgMa,
  validateWebhookSecretBody,
  validateTaiKhoanNhanTienSanQuery,
  validateTaiKhoanNhanTienSanCreate,
  validateTaiKhoanNhanTienSanUpdate,
  SO_TAI_KHOAN_RE,
  MAX_SO_TAI_KHOAN,
  MAX_CHU_TAI_KHOAN,
};
