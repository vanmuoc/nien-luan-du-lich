// src/validators/san/trangThaiDonValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, checkRequiredText } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');

const MAX_SEARCH = 50;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Mã trên URL: tối đa 10 ký tự (cột ttd_ma varchar(10)). */
function validateTrangThaiDonId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã trạng thái đơn' }]);
  if (id.length > 10) fail([{ field: 'id', message: 'Mã trạng thái đơn không hợp lệ' }]);
  return id;
}

/** Query danh sách: page/pageSize + tìm theo tên. */
function validateTrangThaiDonListQuery(query = {}) {
  const errors = [];
  const q = optionalStr(query.q);
  if (q && q.length > MAX_SEARCH) {
    errors.push({ field: 'q', message: `Từ khoá tìm kiếm tối đa ${MAX_SEARCH} ký tự` });
  }
  if (errors.length) fail(errors);
  return { ...parsePaging(query), q };
}

/** Dữ liệu thêm/sửa: nhận PascalCase từ FE, trả snake_case cho service (§6.4). */
function validateTrangThaiDonCreate(body = {}) {
  const errors = [];
  const ten = body.TTD_Ten ?? body.ttd_ten;
  const mota = body.TTD_MoTa ?? body.ttd_mota;

  checkRequiredText(errors, 'ttd_ten', ten, 50);
  if (errors.length) fail(errors);

  return { ttd_ten: str(ten), ttd_mota: optionalStr(mota) };
}

module.exports = {
  validateTrangThaiDonId,
  validateTrangThaiDonListQuery,
  validateTrangThaiDonCreate,
};
