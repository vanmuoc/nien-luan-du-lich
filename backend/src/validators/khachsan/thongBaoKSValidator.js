// src/validators/khachsan/thongBaoKSValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');

const MAX_SEARCH = 50;
const MAX_CODE = 10;
const TRANG_THAI = ['all', 'read', 'unread'];

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Mã thông báo (tba_ma) trên URL: varchar(10). */
function validateThongBaoKSId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã thông báo' }]);
  if (id.length > MAX_CODE) fail([{ field: 'id', message: 'Mã thông báo tối đa 10 ký tự' }]);
  return id;
}

/** Hộp thư khách sạn: phân trang + tìm kiếm + lọc đã đọc/chưa đọc. */
function validateThongBaoKSListQuery(query = {}) {
  const errors = [];
  const q = str(query.q) || null;
  const trangThai = str(query.trangThai) || 'all';

  if (q && q.length > MAX_SEARCH) {
    errors.push({ field: 'q', message: `Từ khoá tìm kiếm tối đa ${MAX_SEARCH} ký tự` });
  }
  if (!TRANG_THAI.includes(trangThai)) {
    errors.push({ field: 'trangThai', message: 'Trạng thái lọc không hợp lệ' });
  }
  if (errors.length) fail(errors);

  return { ...parsePaging(query), q, trangThai };
}

module.exports = { validateThongBaoKSId, validateThongBaoKSListQuery };
