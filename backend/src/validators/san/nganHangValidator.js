// src/validators/san/nganHangValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, checkRequiredText } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');

const MAX_SEARCH = 50;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Mã trên URL: tối đa 10 ký tự (cột nhg_ma varchar(10)). */
function validateNganHangId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã ngân hàng' }]);
  if (id.length > 10) fail([{ field: 'id', message: 'Mã ngân hàng tối đa 10 ký tự' }]);
  return id;
}

/** Query danh sách: page/pageSize + tìm theo mã hoặc tên. */
function validateNganHangListQuery(query = {}) {
  const errors = [];
  const q = optionalStr(query.q);
  if (q && q.length > MAX_SEARCH) {
    errors.push({ field: 'q', message: `Từ khoá tìm kiếm tối đa ${MAX_SEARCH} ký tự` });
  }
  if (errors.length) fail(errors);
  return { ...parsePaging(query), q };
}

/** Dữ liệu thêm/sửa. Mã do hệ thống sinh, không nhận từ client. */
function validateNganHangCreate(body = {}) {
  const errors = [];
  const ten = body.nhg_ten ?? body.NHG_Ten;
  const logo = body.nhg_logo ?? body.NHG_Logo;

  checkRequiredText(errors, 'nhg_ten', ten, 50);
  if (errors.length) fail(errors);

  const payload = { nhg_ten: str(ten) };
  // Chỉ ghi logo khi client thực sự gửi lên (tránh xoá ảnh cũ khi sửa)
  if (logo !== undefined) payload.nhg_logo = optionalStr(logo);
  return payload;
}

module.exports = {
  validateNganHangId,
  validateNganHangListQuery,
  validateNganHangCreate,
};
