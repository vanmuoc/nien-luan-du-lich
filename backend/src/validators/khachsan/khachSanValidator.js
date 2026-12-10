// src/validators/khachsan/khachSanValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { optionalStr } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');

const MAX_SEARCH = 50;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Query danh sách khách sạn cho admin: phân trang + từ khoá. */
function validateKhachSanListQuery(query = {}) {
  const errors = [];
  const q = optionalStr(query.q);

  if (q && q.length > MAX_SEARCH) {
    errors.push({ field: 'q', message: `Từ khoá tìm kiếm tối đa ${MAX_SEARCH} ký tự` });
  }
  if (errors.length) fail(errors);

  return { ...parsePaging(query), q };
}

module.exports = { validateKhachSanListQuery };
