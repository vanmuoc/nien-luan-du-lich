// src/validators/khachsan/danhMucDichVuKSValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, checkRequiredText } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');

const MAX_SEARCH = 50;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Mã nghiệp vụ dạng chuỗi, cột varchar(10). */
function validateDanhMucDichVuKSId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã danh mục dịch vụ' }]);
  if (id.length > 10) fail([{ field: 'id', message: 'Mã danh mục dịch vụ tối đa 10 ký tự' }]);
  return id;
}

/** Query danh sách phân trang: page/pageSize + tìm theo mã hoặc tên. */
function validateDanhMucDichVuKSListQuery(query = {}) {
  const errors = [];
  const q = optionalStr(query.q);
  if (q && q.length > MAX_SEARCH) {
    errors.push({ field: 'q', message: `Từ khoá tìm kiếm tối đa ${MAX_SEARCH} ký tự` });
  }
  if (errors.length) fail(errors);
  return { ...parsePaging(query), q };
}

/** Body thêm/sửa danh mục dịch vụ (icon do middleware upload ghi vào body). */
function validateDanhMucDichVuKSBody(body = {}) {
  const errors = [];
  checkRequiredText(errors, 'dmdvks_ten', body.dmdvks_ten, 50);
  if (errors.length) fail(errors);

  return {
    dmdvks_ten: str(body.dmdvks_ten),
    dmdvks_mota: optionalStr(body.dmdvks_mota),
    dmdvks_icon: optionalStr(body.dmdvks_icon),
  };
}

module.exports = {
  validateDanhMucDichVuKSId,
  validateDanhMucDichVuKSListQuery,
  validateDanhMucDichVuKSBody,
};
