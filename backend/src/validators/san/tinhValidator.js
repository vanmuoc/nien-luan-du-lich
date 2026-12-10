// src/validators/san/tinhValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, checkRequiredText } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');

const MAX_SEARCH = 50;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Mã tỉnh trên URL: tối đa 10 ký tự (cột th_ma varchar(10)). */
function validateTinhId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã tỉnh' }]);
  if (id.length > 10) fail([{ field: 'id', message: 'Mã tỉnh không hợp lệ' }]);
  return id;
}

/** Query danh sách tỉnh: page/pageSize + tìm theo tên. */
function validateTinhListQuery(query = {}) {
  const errors = [];
  const paging = parsePaging(query);
  const q = optionalStr(query.q);

  if (q && q.length > MAX_SEARCH) {
    errors.push({ field: 'q', message: `Từ khoá tìm kiếm tối đa ${MAX_SEARCH} ký tự` });
  }
  if (errors.length) fail(errors);

  return { ...paging, q };
}

/** Mã tỉnh do người dùng nhập (không bắt buộc — bỏ trống thì service tự sinh). */
function readTinhMa(value, errors) {
  const ma = optionalStr(value);
  if (ma && ma.length > 10) {
    errors.push({ field: 'th_ma', message: 'Mã tỉnh tối đa 10 ký tự' });
  }
  return ma;
}

/**
 * Dữ liệu thêm tỉnh. Nhận PascalCase từ FE và trả snake_case cho service
 * (map tường minh ở biên — §6.4).
 */
function validateTinhCreate(body = {}) {
  const errors = [];
  const ma = readTinhMa(body.TH_Ma ?? body.th_ma, errors);
  const ten = body.TH_Ten ?? body.th_ten;
  const gps = body.TH_GPS ?? body.th_gps;

  checkRequiredText(errors, 'th_ten', ten, 50);
  if (errors.length) fail(errors);

  return {
    th_ma: ma,
    th_ten: str(ten),
    th_gps: optionalStr(gps),
  };
}

/** Cập nhật tỉnh: không cho đổi mã, chỉ đổi tên/GPS. */
function validateTinhUpdate(body = {}) {
  const { th_ma: _ignored, ...payload } = validateTinhCreate(body);
  return payload;
}

module.exports = {
  validateTinhId,
  validateTinhListQuery,
  validateTinhCreate,
  validateTinhUpdate,
};
