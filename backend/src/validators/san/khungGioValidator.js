// src/validators/san/khungGioValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, checkRequiredText } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');

const MAX_SEARCH = 50;

/** Giờ dạng HH:MM hoặc HH:MM:SS (cột `time`). */
const TIME = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

function readTime(errors, field, raw, label) {
  const value = str(raw);
  if (!value) {
    errors.push({ field, message: `Bắt buộc nhập ${label}` });
  } else if (!TIME.test(value)) {
    errors.push({ field, message: `${label} phải có dạng HH:MM` });
  }
  return value;
}

function validateKhungGioId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã khung giờ' }]);
  if (id.length > 10) fail([{ field: 'id', message: 'Mã khung giờ tối đa 10 ký tự' }]);
  return id;
}

/** Query danh sách phân trang: page/pageSize + tìm theo mã hoặc tên. */
function validateKhungGioListQuery(query = {}) {
  const errors = [];
  const q = optionalStr(query.q);
  if (q && q.length > MAX_SEARCH) {
    errors.push({ field: 'q', message: `Từ khoá tìm kiếm tối đa ${MAX_SEARCH} ký tự` });
  }
  if (errors.length) fail(errors);
  return { ...parsePaging(query), q };
}

/** Body thêm/sửa khung giờ; `ks_ma` lấy từ token. */
function validateKhungGioBody(body = {}) {
  const errors = [];
  checkRequiredText(errors, 'kg_ten', body.kg_ten, 50);
  const kgCheckin = readTime(errors, 'kg_checkin', body.kg_checkin, 'giờ nhận phòng');
  const kgCheckout = readTime(errors, 'kg_checkout', body.kg_checkout, 'giờ trả phòng');
  if (errors.length) fail(errors);

  return {
    kg_ten: str(body.kg_ten),
    kg_checkin: kgCheckin,
    kg_checkout: kgCheckout,
  };
}

module.exports = { validateKhungGioId, validateKhungGioListQuery, validateKhungGioBody };
