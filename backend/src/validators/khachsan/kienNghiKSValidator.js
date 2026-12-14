// src/validators/khachsan/kienNghiKSValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');

const MAX_SEARCH = 50;
const MAX_CODE = 10;
const MIN_TITLE = 5;
const MAX_TITLE = 200;
const MIN_CONTENT = 10;
const MAX_CONTENT = 5000;
const MIN_REPLY = 1;
const TRANG_THAI = ['all', 'TTKN01', 'TTKN02', 'TTKN03', 'TTKN04'];

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Chuỗi bắt buộc nằm trong khoảng độ dài (khớp CHECK của bảng). */
function checkRange(errors, field, value, min, max) {
  if (!value) {
    errors.push({ field, message: 'Bắt buộc nhập' });
    return;
  }
  if (value.length < min) {
    errors.push({ field, message: `Phải có ít nhất ${min} ký tự` });
    return;
  }
  if (value.length > max) {
    errors.push({ field, message: `Không được vượt quá ${max} ký tự` });
  }
}

/** Mã kiến nghị (kn_ma) trên URL: varchar(10). */
function validateKienNghiKSId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã kiến nghị' }]);
  if (id.length > MAX_CODE) fail([{ field: 'id', message: 'Mã kiến nghị tối đa 10 ký tự' }]);
  return id;
}

/** Danh sách kiến nghị của khách sạn: phân trang + tìm kiếm + lọc trạng thái. */
function validateKienNghiKSListQuery(query = {}) {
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

/** Body tạo/sửa kiến nghị: tiêu đề + nội dung tin đầu tiên. */
function validateKienNghiKSBody(body = {}) {
  const errors = [];
  const tieuDe = str(body.tieude);
  const noiDung = str(body.noidung);

  checkRange(errors, 'tieude', tieuDe, MIN_TITLE, MAX_TITLE);
  checkRange(errors, 'noidung', noiDung, MIN_CONTENT, MAX_CONTENT);

  if (errors.length) fail(errors);
  return { tieude: tieuDe, noidung: noiDung };
}

/** Body trả lời: nội dung 1–5000 ký tự (có thể kèm tệp). */
function validateKienNghiKSReply(body = {}) {
  const errors = [];
  const noiDung = str(body.noidung);

  checkRange(errors, 'noidung', noiDung, MIN_REPLY, MAX_CONTENT);

  if (errors.length) fail(errors);
  return { noidung: noiDung };
}

module.exports = {
  validateKienNghiKSId,
  validateKienNghiKSListQuery,
  validateKienNghiKSBody,
  validateKienNghiKSReply,
};
