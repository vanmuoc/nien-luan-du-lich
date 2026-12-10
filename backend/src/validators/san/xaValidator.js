// src/validators/san/xaValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, checkRequiredText } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');

const MAX_SEARCH = 50;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Mã xã trên URL: tối đa 10 ký tự (cột xa_ma varchar(10)). */
function validateXaId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã xã' }]);
  if (id.length > 10) fail([{ field: 'id', message: 'Mã xã không hợp lệ' }]);
  return id;
}

/** Mã tỉnh dùng để lọc/tạo xã (bắt buộc khi tạo, tuỳ chọn khi lọc). */
function readTinhMa(value, errors, required) {
  const ma = optionalStr(value);
  if (!ma) {
    if (required) errors.push({ field: 'th_ma', message: 'Bắt buộc chọn tỉnh' });
    return null;
  }
  if (ma.length > 10) errors.push({ field: 'th_ma', message: 'Mã tỉnh không hợp lệ' });
  return ma;
}

function checkSearch(errors, q) {
  if (q && q.length > MAX_SEARCH) {
    errors.push({ field: 'q', message: `Từ khoá tìm kiếm tối đa ${MAX_SEARCH} ký tự` });
  }
}

/** Query danh sách xã: page/pageSize + lọc theo tỉnh + tìm theo tên. */
function validateXaListQuery(query = {}) {
  const errors = [];
  const q = optionalStr(query.q);
  const thMa = readTinhMa(query.th_ma ?? query.thMa, errors, false);
  checkSearch(errors, q);
  if (errors.length) fail(errors);
  return { ...parsePaging(query), th_ma: thMa, q };
}

/** Query danh mục xã của một tỉnh (dropdown, không phân trang). */
function validateXaLookupQuery(query = {}) {
  const errors = [];
  const thMa = readTinhMa(query.th_ma ?? query.thMa, errors, true);
  if (errors.length) fail(errors);
  return { th_ma: thMa };
}

/** Dữ liệu thêm/sửa xã: nhận PascalCase từ FE, trả snake_case cho service. */
function validateXaCreate(body = {}) {
  const errors = [];
  const ma = optionalStr(body.XA_Ma ?? body.xa_ma);
  const ten = body.XA_Ten ?? body.xa_ten;
  const gps = body.XA_GPS ?? body.Xa_GPS ?? body.xa_gps;
  const thMa = readTinhMa(body.TH_Ma ?? body.th_ma, errors, true);

  if (ma && ma.length > 10) errors.push({ field: 'xa_ma', message: 'Mã xã tối đa 10 ký tự' });
  checkRequiredText(errors, 'xa_ten', ten, 50);
  if (errors.length) fail(errors);

  return { xa_ma: ma, xa_ten: str(ten), xa_gps: optionalStr(gps), th_ma: thMa };
}

/** Cập nhật xã: không cho đổi mã. */
function validateXaUpdate(body = {}) {
  const { xa_ma, ...payload } = validateXaCreate(body);
  return payload;
}

module.exports = {
  validateXaId,
  validateXaListQuery,
  validateXaLookupQuery,
  validateXaCreate,
  validateXaUpdate,
};
