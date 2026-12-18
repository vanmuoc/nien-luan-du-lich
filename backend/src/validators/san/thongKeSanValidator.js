// src/validators/san/thongKeSanValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str } = require('../common');
const {
  validateDoanhThuTongQuanQuery: validateDoanhThuTongQuanKS,
  validateDoanhThuThoiGianQuery: validateDoanhThuThoiGianKS,
  validateDoanhThuNhomQuery: validateDoanhThuNhomKS,
} = require('../khachsan/thongKeKSValidator');
const {
  validateDanhGiaTongQuanQuery: validateDanhGiaTongQuanKS,
  validateDanhGiaThoiGianQuery: validateDanhGiaThoiGianKS,
  validateDanhGiaNhomQuery: validateDanhGiaNhomKS,
} = require('../khachsan/danhGiaKSValidator');

const MA_KHACH_SAN = /^[A-Za-z0-9_]{1,20}$/;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/**
 * Bộ lọc khách sạn của sàn (UC-ADM-THONGKE-01):
 * - thiếu/rỗng/`all` ⇒ `null` = **toàn sàn**;
 * - còn lại phải đúng dạng mã nghiệp vụ (tối đa 20 ký tự chữ/số/`_`).
 *
 * Route khách sạn **không** dùng validator này: `ks_ma` của khách sạn luôn lấy từ token
 * (`BE-AUTH-10`, `SEC-10`), không nhận từ query.
 */
function docKsMa(query) {
  const text = str(query.ksMa);
  if (!text || text === 'all') return null;
  if (!MA_KHACH_SAN.test(text)) {
    fail([{ field: 'ksMa', message: 'Mã khách sạn không hợp lệ' }]);
  }
  return text;
}

/** Ghép bộ lọc khách sạn vào validator dùng chung của màn khách sạn. */
function kemKsMa(validate) {
  return (query = {}) => ({ ...validate(query), ksMa: docKsMa(query) });
}

/** Bộ lọc khu/phòng/dịch vụ của trang thống kê nhận xét chỉ cần `ksMa`. */
function validateLocDanhGiaQuery(query = {}) {
  return { ksMa: docKsMa(query) };
}

module.exports = {
  validateDoanhThuTongQuanQuery: kemKsMa(validateDoanhThuTongQuanKS),
  validateDoanhThuThoiGianQuery: kemKsMa(validateDoanhThuThoiGianKS),
  validateDoanhThuNhomQuery: kemKsMa(validateDoanhThuNhomKS),
  validateDanhGiaTongQuanQuery: kemKsMa(validateDanhGiaTongQuanKS),
  validateDanhGiaThoiGianQuery: kemKsMa(validateDanhGiaThoiGianKS),
  validateDanhGiaNhomQuery: kemKsMa(validateDanhGiaNhomKS),
  validateLocDanhGiaQuery,
};
