// src/validators/khachsan/tangValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, checkRequiredText } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');

/** Số tầng tối đa cho một lần tạo nhanh, tránh ghi quá nhiều bản ghi một request. */
const MAX_BULK = 200;
const MAX_SEARCH = 50;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Mã nghiệp vụ dạng chuỗi, cột varchar(10). */
function readCode(errors, field, raw) {
  const value = str(raw);
  if (!value) {
    errors.push({ field, message: 'Bắt buộc nhập' });
  } else if (value.length > 10) {
    errors.push({ field, message: 'Tối đa 10 ký tự' });
  }
  return value;
}

function validateTangId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã tầng' }]);
  if (id.length > 10) fail([{ field: 'id', message: 'Mã tầng tối đa 10 ký tự' }]);
  return id;
}

/** Query danh sách: bắt buộc `khuMa`. */
function validateTangListQuery(query = {}) {
  const errors = [];
  const khuMa = readCode(errors, 'khuMa', query.khuMa);
  if (errors.length) fail(errors);
  return { khuMa };
}

/** Query danh sách phân trang theo khu: page/pageSize + tìm kiếm. */
function validateTangPageQuery(query = {}) {
  const errors = [];
  const khuMa = readCode(errors, 'khuMa', query.khuMa);
  const q = optionalStr(query.q);
  if (q && q.length > MAX_SEARCH) {
    errors.push({ field: 'q', message: `Từ khoá tìm kiếm tối đa ${MAX_SEARCH} ký tự` });
  }
  if (errors.length) fail(errors);
  return { ...parsePaging(query), khuMa, q };
}

/** Body thêm/sửa tầng. */
function validateTangBody(body = {}) {
  const errors = [];
  const khuMa = readCode(errors, 'khu_ma', body.khu_ma);
  checkRequiredText(errors, 'tang_ten', body.tang_ten, 50);
  if (errors.length) fail(errors);

  return {
    khu_ma: khuMa,
    tang_ten: str(body.tang_ten),
  };
}

/** Body sửa tầng: không đổi khu. */
function validateTangUpdate(body = {}) {
  const errors = [];
  checkRequiredText(errors, 'tang_ten', body.tang_ten, 50);
  if (errors.length) fail(errors);
  return { tang_ten: str(body.tang_ten) };
}

function readInt(errors, field, raw, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  const value = Number(raw);
  if (!Number.isInteger(value)) {
    errors.push({ field, message: 'Phải là số nguyên' });
    return 0;
  }
  if (value < min || value > max) {
    errors.push({ field, message: `Phải nằm trong khoảng ${min} - ${max}` });
  }
  return value;
}

/** Body tạo nhanh dải tầng. */
function validateTangBulk(body = {}) {
  const errors = [];
  const khuMa = readCode(errors, 'khu_ma', body.khu_ma);
  const tuTang = readInt(errors, 'tu_tang', body.tu_tang);
  const denTang = readInt(errors, 'den_tang', body.den_tang);

  const tienTo = optionalStr(body.tien_to);
  const hauTo = optionalStr(body.hau_to);
  if (tienTo && tienTo.length > 10) errors.push({ field: 'tien_to', message: 'Tối đa 10 ký tự' });
  if (hauTo && hauTo.length > 10) errors.push({ field: 'hau_to', message: 'Tối đa 10 ký tự' });

  if (tuTang > denTang) {
    errors.push({ field: 'tu_tang', message: 'Từ tầng phải nhỏ hơn hoặc bằng đến tầng' });
  } else if (denTang - tuTang + 1 > MAX_BULK) {
    errors.push({ field: 'den_tang', message: `Mỗi lần tạo tối đa ${MAX_BULK} tầng` });
  }

  if (errors.length) fail(errors);

  return {
    khu_ma: khuMa,
    tu_tang: tuTang,
    den_tang: denTang,
    tien_to: tienTo || '',
    hau_to: hauTo || '',
  };
}

/** Body đổi thứ tự tầng. */
function validateTangOrder(body = {}) {
  const errors = [];
  const thuTu = readInt(errors, 'thu_tu', body.thu_tu);
  if (errors.length) fail(errors);
  return { thu_tu: thuTu };
}

module.exports = {
  validateTangId,
  validateTangListQuery,
  validateTangPageQuery,
  validateTangBody,
  validateTangUpdate,
  validateTangBulk,
  validateTangOrder,
};
