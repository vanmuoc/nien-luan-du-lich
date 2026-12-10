// src/validators/khachsan/danhMucPhongValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, checkRequiredText } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');

const MAX_SEARCH = 50;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Mã nghiệp vụ dạng chuỗi, cột varchar(10). */
function validateDanhMucPhongId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã danh mục phòng' }]);
  if (id.length > 10) fail([{ field: 'id', message: 'Mã danh mục phòng tối đa 10 ký tự' }]);
  return id;
}

/** Query danh sách phân trang: page/pageSize + tìm theo mã hoặc tên. */
function validateDanhMucPhongListQuery(query = {}) {
  const errors = [];
  const q = optionalStr(query.q);
  if (q && q.length > MAX_SEARCH) {
    errors.push({ field: 'q', message: `Từ khoá tìm kiếm tối đa ${MAX_SEARCH} ký tự` });
  }
  if (errors.length) fail(errors);
  return { ...parsePaging(query), q };
}

/**
 * Body thêm/sửa danh mục phòng.
 * `dmp_icon` đã được middleware upload ghi vào body khi có file mới.
 */
function validateDanhMucPhongBody(body = {}) {
  const errors = [];
  checkRequiredText(errors, 'dmp_ten', body.dmp_ten, 50);
  if (errors.length) fail(errors);

  return {
    dmp_ten: str(body.dmp_ten),
    dmp_mota: optionalStr(body.dmp_mota),
    dmp_icon: optionalStr(body.dmp_icon),
  };
}

module.exports = {
  validateDanhMucPhongId,
  validateDanhMucPhongListQuery,
  validateDanhMucPhongBody,
};
