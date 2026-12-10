// src/validators/common.js
/**
 * Hàm dùng chung cho validator thuần (BE-VL-05: không thêm thư viện).
 * Chỉ kiểm tra đúng ràng buộc đang có trong DB (CHECK/NOT NULL) — không chặt hơn.
 */

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const PHONE_RE = /^[0-9+\-]{9,14}$/;

/** Chuỗi đã trim, hoặc '' nếu không phải chuỗi. */
function str(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/** Chuỗi đã trim, hoặc null nếu rỗng. */
function optionalStr(value) {
  const text = str(value);
  return text === '' ? null : text;
}

/** Đẩy lỗi vào mảng nếu email sai định dạng (CHECK chk_*_email). */
function checkEmail(errors, field, value, { required = false } = {}) {
  const email = str(value);
  if (!email) {
    if (required) errors.push({ field, message: 'Bắt buộc nhập email' });
    return;
  }
  if (!EMAIL_RE.test(email)) {
    errors.push({ field, message: 'Email không đúng định dạng' });
  }
}

/** Đẩy lỗi vào mảng nếu số điện thoại sai định dạng (CHECK chk_*_sdt). */
function checkPhone(errors, field, value) {
  const phone = optionalStr(value);
  if (phone && !PHONE_RE.test(phone)) {
    errors.push({ field, message: 'Số điện thoại phải gồm 9-14 chữ số, có thể có + hoặc -' });
  }
}

/** Đẩy lỗi nếu chuỗi bắt buộc rỗng hoặc vượt độ dài cột. */
function checkRequiredText(errors, field, value, maxLength) {
  const text = str(value);
  if (!text) {
    errors.push({ field, message: 'Bắt buộc nhập' });
  } else if (maxLength && text.length > maxLength) {
    errors.push({ field, message: `Không được vượt quá ${maxLength} ký tự` });
  }
}

module.exports = { EMAIL_RE, PHONE_RE, str, optionalStr, checkEmail, checkPhone, checkRequiredText };
