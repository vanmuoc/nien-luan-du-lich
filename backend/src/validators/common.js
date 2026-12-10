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

/** Số nguyên không âm; trả `undefined` nếu client không gửi. */
function readInt(errors, field, raw, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  if (raw === undefined || raw === null || raw === '') return undefined;
  const value = Number(raw);
  if (!Number.isFinite(value) || !Number.isInteger(value)) {
    errors.push({ field, message: 'Phải là số nguyên' });
    return undefined;
  }
  if (value < min || value > max) {
    errors.push({ field, message: `Phải nằm trong khoảng ${min} - ${max}` });
  }
  return value;
}

/** Số thực không âm; trả `undefined` nếu client không gửi. */
function readNumber(errors, field, raw, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  if (raw === undefined || raw === null || raw === '') return undefined;
  const value = Number(raw);
  if (!Number.isFinite(value)) {
    errors.push({ field, message: 'Phải là số' });
    return undefined;
  }
  if (value < min || value > max) {
    errors.push({ field, message: `Phải nằm trong khoảng ${min} - ${max}` });
  }
  return value;
}

/** Giá trị đúng/sai; trả `undefined` nếu client không gửi. */
function readBoolean(errors, field, raw) {
  if (raw === undefined) return undefined;
  if (typeof raw === 'boolean') return raw;
  if (raw === 'true' || raw === '1' || raw === 1) return true;
  if (raw === 'false' || raw === '0' || raw === 0) return false;
  errors.push({ field, message: 'Giá trị đúng/sai không hợp lệ' });
  return undefined;
}

/**
 * `datetime-local` (YYYY-MM-DDTHH:mm) → chuỗi cho cột `timestamp without time zone`.
 * Giữ nguyên giờ tường (không đổi múi giờ) để đọc lại đúng giờ người dùng nhập.
 */
function readDateTime(errors, field, raw) {
  if (raw === undefined) return undefined;
  if (raw === null || raw === '') return null;

  const text = String(raw).trim().replace('T', ' ');
  const match = text.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})(:\d{2})?/);
  const date = new Date(`${match ? `${match[1]}T${match[2]}${match[3] || ':00'}` : text}`);
  if (!match || Number.isNaN(date.getTime())) {
    errors.push({ field, message: 'Thời gian không hợp lệ' });
    return undefined;
  }
  return `${match[1]} ${match[2]}${match[3] || ':00'}`;
}

/** Ngày dạng YYYY-MM-DD cho cột `date`; chuỗi rỗng → null. */
function readDate(errors, field, raw) {
  if (raw === undefined) return undefined;
  if (raw === null || raw === '') return null;

  const text = String(raw).trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || Number.isNaN(new Date(text).getTime())) {
    errors.push({ field, message: 'Ngày không hợp lệ (YYYY-MM-DD)' });
    return undefined;
  }
  return text;
}

module.exports = {
  EMAIL_RE,
  PHONE_RE,
  str,
  optionalStr,
  checkEmail,
  checkPhone,
  checkRequiredText,
  readInt,
  readNumber,
  readBoolean,
  readDateTime,
  readDate,
};
