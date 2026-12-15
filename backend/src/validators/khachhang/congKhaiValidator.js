// src/validators/khachhang/congKhaiValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { parsePaging } = require('../../shared/utils/paging');
const { str, readInt } = require('../common');

const TU_KHOA_MAX = 50;
const MA_TINH_MAX = 10;
const MA_PHONG_MAX = 10;
const SO_NGAY_MIN = 1;
const SO_NGAY_MAX = 30;
const SO_NGAY_MAC_DINH = 14;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/**
 * Query danh sách phòng công khai: phân trang + tìm theo tên phòng/khách sạn + lọc tỉnh.
 * `page`/`pageSize` do `parsePaging` kẹp về khoảng hợp lệ (API-07).
 */
function validatePhongCongKhaiListQuery(query = {}) {
  const errors = [];

  const q = str(query.q);
  if (q.length > TU_KHOA_MAX) {
    errors.push({ field: 'q', message: `Từ khoá tối đa ${TU_KHOA_MAX} ký tự` });
  }

  const tinh = str(query.tinh);
  if (tinh.length > MA_TINH_MAX) {
    errors.push({ field: 'tinh', message: 'Mã tỉnh không hợp lệ' });
  }

  if (errors.length) fail(errors);

  return {
    ...parsePaging(query),
    q: q || null,
    tinh: tinh || null,
  };
}

/** `:phongMa` trên URL: chỉ chữ, số, gạch dưới, tối đa 10 ký tự (khớp varchar(10)). */
function validatePhongMaParam(raw) {
  const value = str(raw);
  if (!value) {
    fail([{ field: 'phongMa', message: 'Thiếu mã phòng' }]);
  }
  if (value.length > MA_PHONG_MAX || !/^[A-Za-z0-9_]+$/.test(value)) {
    fail([{ field: 'phongMa', message: 'Mã phòng không hợp lệ' }]);
  }
  return value;
}

/** Query trang chi tiết: `soNgay` 1..30, mặc định 14. */
function validateChiTietPhongQuery(query = {}) {
  const errors = [];
  const soNgay = readInt(errors, 'soNgay', query.soNgay, {
    min: SO_NGAY_MIN,
    max: SO_NGAY_MAX,
  });
  if (errors.length) fail(errors);
  return { soNgay: soNgay ?? SO_NGAY_MAC_DINH };
}

module.exports = {
  validatePhongCongKhaiListQuery,
  validatePhongMaParam,
  validateChiTietPhongQuery,
  SO_NGAY_MAC_DINH,
};
