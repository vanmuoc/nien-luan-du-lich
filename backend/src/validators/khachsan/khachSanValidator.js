// src/validators/khachsan/khachSanValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');

const MAX_SEARCH = 50;
const MAX_CODE = 10;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Query danh sách khách sạn cho admin: phân trang + từ khoá + địa lý. */
function validateKhachSanListQuery(query = {}) {
  const errors = [];
  const q = optionalStr(query.q);
  const thMa = optionalStr(query.th_ma);
  const xaMa = optionalStr(query.xa_ma);

  if (q && q.length > MAX_SEARCH) {
    errors.push({ field: 'q', message: `Từ khoá tìm kiếm tối đa ${MAX_SEARCH} ký tự` });
  }
  if (thMa && thMa.length > MAX_CODE) {
    errors.push({ field: 'th_ma', message: `Mã tỉnh tối đa ${MAX_CODE} ký tự` });
  }
  if (xaMa && xaMa.length > MAX_CODE) {
    errors.push({ field: 'xa_ma', message: `Mã xã tối đa ${MAX_CODE} ký tự` });
  }
  if (errors.length) fail(errors);

  return { ...parsePaging(query), q, th_ma: thMa, xa_ma: xaMa };
}

/** Query tra cứu khách sạn theo xã cho dropdown: bắt buộc `xa_ma`. */
function validateKhachSanLookupQuery(query = {}) {
  const errors = [];
  const xaMa = str(query.xa_ma);

  if (!xaMa) {
    errors.push({ field: 'xa_ma', message: 'Bắt buộc chọn xã/phường' });
  } else if (xaMa.length > MAX_CODE) {
    errors.push({ field: 'xa_ma', message: `Mã xã tối đa ${MAX_CODE} ký tự` });
  }
  if (errors.length) fail(errors);

  return { xa_ma: xaMa };
}

module.exports = { validateKhachSanListQuery, validateKhachSanLookupQuery };
