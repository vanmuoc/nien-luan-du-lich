// src/validators/san/kienNghiAdminValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');

const MAX_SEARCH = 50;
const MAX_CODE = 10;
const MIN_REPLY = 1;
const MAX_CONTENT = 5000;
const TRANG_THAI = ['all', 'TTKN01', 'TTKN02', 'TTKN03', 'TTKN04'];

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Mã kiến nghị (kn_ma) trên URL: varchar(10). */
function validateKienNghiAdminId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã kiến nghị' }]);
  if (id.length > MAX_CODE) fail([{ field: 'id', message: 'Mã kiến nghị tối đa 10 ký tự' }]);
  return id;
}

/** Danh sách kiến nghị cho quản trị sàn: phân trang + tìm kiếm + lọc. */
function validateKienNghiAdminListQuery(query = {}) {
  const errors = [];
  const q = str(query.q) || null;
  const trangThai = str(query.trangThai) || 'all';
  const ksMa = str(query.ksMa) || null;

  if (q && q.length > MAX_SEARCH) {
    errors.push({ field: 'q', message: `Từ khoá tìm kiếm tối đa ${MAX_SEARCH} ký tự` });
  }
  if (!TRANG_THAI.includes(trangThai)) {
    errors.push({ field: 'trangThai', message: 'Trạng thái lọc không hợp lệ' });
  }
  if (ksMa && ksMa.length > MAX_CODE) {
    errors.push({ field: 'ksMa', message: `Mã khách sạn tối đa ${MAX_CODE} ký tự` });
  }
  if (errors.length) fail(errors);

  return { ...parsePaging(query), q, trangThai, ksMa };
}

/** Body trả lời: nội dung 1–5000 ký tự (có thể kèm tệp). */
function validateKienNghiAdminReply(body = {}) {
  const errors = [];
  const noiDung = str(body.noidung);

  if (!noiDung) {
    errors.push({ field: 'noidung', message: 'Bắt buộc nhập' });
  } else if (noiDung.length > MAX_CONTENT) {
    errors.push({ field: 'noidung', message: `Không được vượt quá ${MAX_CONTENT} ký tự` });
  }
  if (errors.length) fail(errors);

  return { noidung: noiDung };
}

module.exports = {
  validateKienNghiAdminId,
  validateKienNghiAdminListQuery,
  validateKienNghiAdminReply,
};
