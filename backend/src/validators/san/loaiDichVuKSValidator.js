// src/validators/san/loaiDichVuKSValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, checkRequiredText } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');

const MAX_SEARCH = 50;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Mã trên URL: tối đa 10 ký tự (cột ldvks_ma varchar(10)). */
function validateLoaiDichVuKSId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã loại dịch vụ' }]);
  if (id.length > 10) fail([{ field: 'id', message: 'Mã loại dịch vụ tối đa 10 ký tự' }]);
  return id;
}

/** Query danh sách: page/pageSize + tìm theo mã hoặc tên. */
function validateLoaiDichVuKSListQuery(query = {}) {
  const errors = [];
  const q = optionalStr(query.q);
  if (q && q.length > MAX_SEARCH) {
    errors.push({ field: 'q', message: `Từ khoá tìm kiếm tối đa ${MAX_SEARCH} ký tự` });
  }
  if (errors.length) fail(errors);
  return { ...parsePaging(query), q };
}

/** Dữ liệu thêm/sửa. Mã do hệ thống sinh. */
function validateLoaiDichVuKSCreate(body = {}) {
  const errors = [];
  const ten = body.ldvks_ten ?? body.LDVKS_Ten;
  const mota = body.ldvks_mota ?? body.LDVKS_MoTa;

  checkRequiredText(errors, 'ldvks_ten', ten, 50);
  if (errors.length) fail(errors);

  return { ldvks_ten: str(ten), ldvks_mota: optionalStr(mota) };
}

module.exports = {
  validateLoaiDichVuKSId,
  validateLoaiDichVuKSListQuery,
  validateLoaiDichVuKSCreate,
};
