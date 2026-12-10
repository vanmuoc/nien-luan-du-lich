// src/validators/khachsan/khuValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, checkRequiredText } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');

const MAX_SEARCH = 50;

/** Mã nghiệp vụ dạng chuỗi, cột varchar(10). */
function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

function validateKhuId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã khu' }]);
  if (id.length > 10) fail([{ field: 'id', message: 'Mã khu tối đa 10 ký tự' }]);
  return id;
}

/** Query danh sách phân trang: page/pageSize + tìm theo mã hoặc tên. */
function validateKhuListQuery(query = {}) {
  const errors = [];
  const q = optionalStr(query.q);
  if (q && q.length > MAX_SEARCH) {
    errors.push({ field: 'q', message: `Từ khoá tìm kiếm tối đa ${MAX_SEARCH} ký tự` });
  }
  if (errors.length) fail(errors);
  return { ...parsePaging(query), q };
}

/** Body thêm/sửa khu. Mã do hệ thống sinh, `ks_ma` lấy từ token. */
function validateKhuBody(body = {}) {
  const errors = [];
  checkRequiredText(errors, 'khu_ten', body.khu_ten, 50);
  if (errors.length) fail(errors);

  return {
    khu_ten: str(body.khu_ten),
    khu_mota: optionalStr(body.khu_mota),
  };
}

module.exports = { validateKhuId, validateKhuListQuery, validateKhuBody };
