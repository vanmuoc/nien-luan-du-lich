// src/validators/san/thongBaoAdminValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, checkRequiredText } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');

const MAX_SEARCH = 50;
const MAX_CODE = 10;
const MAX_TITLE = 200;
const MAX_CONTENT = 5000;
const MAX_HOTELS = 100;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Mã thông báo: varchar(10), sinh tự động ở service. */
function validateThongBaoId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã thông báo' }]);
  if (id.length > MAX_CODE) fail([{ field: 'id', message: 'Mã thông báo tối đa 10 ký tự' }]);
  return id;
}

/** Danh sách phiếu admin đã gửi: phân trang + tìm theo tiêu đề/nội dung/mã. */
function validateThongBaoListQuery(query = {}) {
  const errors = [];
  const q = str(query.q) || null;

  if (q && q.length > MAX_SEARCH) {
    errors.push({ field: 'q', message: `Từ khoá tìm kiếm tối đa ${MAX_SEARCH} ký tự` });
  }
  if (errors.length) fail(errors);

  return { ...parsePaging(query), q };
}

/**
 * `ksMas` từ multipart có thể là JSON string hoặc chuỗi phân cách dấu phẩy.
 * Loại trùng và bỏ giá trị rỗng trước khi kiểm tra.
 */
function parseHotelIds(raw) {
  let list = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      list = Array.isArray(parsed) ? parsed : [];
    } catch {
      list = raw.split(',');
    }
  }
  return [...new Set(list.map((item) => str(item)).filter(Boolean))];
}

/** Body soạn thông báo: tiêu đề, nội dung, danh sách khách sạn nhận. */
function validateThongBaoBody(body = {}) {
  const errors = [];

  const tieuDe = str(body.tba_tieude);
  checkRequiredText(errors, 'tba_tieude', tieuDe, MAX_TITLE);

  const noiDung = str(body.tba_noidung);
  checkRequiredText(errors, 'tba_noidung', noiDung, MAX_CONTENT);

  const ksMas = parseHotelIds(body.ksMas);
  if (ksMas.length === 0) {
    errors.push({ field: 'ksMas', message: 'Chọn ít nhất một khách sạn nhận thông báo' });
  } else if (ksMas.length > MAX_HOTELS) {
    errors.push({ field: 'ksMas', message: `Mỗi lần gửi tối đa ${MAX_HOTELS} khách sạn` });
  }
  ksMas.forEach((ma) => {
    if (ma.length > MAX_CODE) {
      errors.push({ field: 'ksMas', message: `Mã khách sạn "${ma}" tối đa ${MAX_CODE} ký tự` });
    }
  });

  if (errors.length) fail(errors);

  return { tba_tieude: tieuDe, tba_noidung: noiDung, ksMas };
}

module.exports = {
  validateThongBaoId,
  validateThongBaoListQuery,
  validateThongBaoBody,
};
