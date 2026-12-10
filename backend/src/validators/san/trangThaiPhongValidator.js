// src/validators/san/trangThaiPhongValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, checkRequiredText } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');

const MAX_SEARCH = 50;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Mã trên URL: tối đa 10 ký tự (cột ttp_ma varchar(10)). */
function validateTrangThaiPhongId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã trạng thái phòng' }]);
  if (id.length > 10) fail([{ field: 'id', message: 'Mã trạng thái phòng tối đa 10 ký tự' }]);
  return id;
}

/** Query danh sách: page/pageSize + tìm theo mã hoặc tên. */
function validateTrangThaiPhongListQuery(query = {}) {
  const errors = [];
  const q = optionalStr(query.q);
  if (q && q.length > MAX_SEARCH) {
    errors.push({ field: 'q', message: `Từ khoá tìm kiếm tối đa ${MAX_SEARCH} ký tự` });
  }
  if (errors.length) fail(errors);
  return { ...parsePaging(query), q };
}

/**
 * Dữ liệu thêm/sửa. Mã do hệ thống sinh.
 * Bảng `trang_thai_phong` chỉ có ttp_ma và ttp_ten — không có cột mô tả.
 */
function validateTrangThaiPhongCreate(body = {}) {
  const errors = [];
  const ten = body.ttp_ten ?? body.TTP_Ten;

  checkRequiredText(errors, 'ttp_ten', ten, 50);
  if (errors.length) fail(errors);

  return { ttp_ten: str(ten) };
}

module.exports = {
  validateTrangThaiPhongId,
  validateTrangThaiPhongListQuery,
  validateTrangThaiPhongCreate,
};
