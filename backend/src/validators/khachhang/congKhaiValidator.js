// src/validators/khachhang/congKhaiValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { parsePaging } = require('../../shared/utils/paging');
const { str, readInt } = require('../common');

const TU_KHOA_MAX = 50;
const MA_TINH_MAX = 10;
const MA_PHONG_MAX = 10;
const MA_KHACHSAN_MAX = 10;
const MA_DANH_MUC_MAX = 10;
const SO_NGAY_MIN = 1;
const SO_NGAY_MAX = 30;
const SO_NGAY_MAC_DINH = 14;

/** Mã nghiệp vụ dạng chuỗi (`KS00000002`, `DMP0000005`): chữ, số, gạch dưới. */
const MA_HOP_LE = /^[A-Za-z0-9_]+$/;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/**
 * Query danh sách phòng công khai: phân trang + tìm theo tên phòng/khách sạn + lọc tỉnh.
 * `ks`/`dmp` là filter của trang khách sạn (tab Phòng, UC-KH-KHACHSAN-01 §4).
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

  const ks = str(query.ks);
  if (ks.length > MA_KHACHSAN_MAX || (ks && !MA_HOP_LE.test(ks))) {
    errors.push({ field: 'ks', message: 'Mã khách sạn không hợp lệ' });
  }

  const dmp = str(query.dmp);
  if (dmp.length > MA_DANH_MUC_MAX || (dmp && !MA_HOP_LE.test(dmp))) {
    errors.push({ field: 'dmp', message: 'Mã danh mục không hợp lệ' });
  }

  if (errors.length) fail(errors);

  return {
    ...parsePaging(query),
    q: q || null,
    tinh: tinh || null,
    ks: ks || null,
    dmp: dmp || null,
  };
}

/** `:phongMa` trên URL: chỉ chữ, số, gạch dưới, tối đa 10 ký tự (khớp varchar(10)). */
function validatePhongMaParam(raw) {
  const value = str(raw);
  if (!value) {
    fail([{ field: 'phongMa', message: 'Thiếu mã phòng' }]);
  }
  if (value.length > MA_PHONG_MAX || !MA_HOP_LE.test(value)) {
    fail([{ field: 'phongMa', message: 'Mã phòng không hợp lệ' }]);
  }
  return value;
}

/** `:ksMa` trên URL (trang khách sạn): như `:phongMa` nhưng khớp `khachsan.ks_ma` varchar(10). */
function validateKsMaParam(raw) {
  const value = str(raw);
  if (!value) {
    fail([{ field: 'ksMa', message: 'Thiếu mã khách sạn' }]);
  }
  if (value.length > MA_KHACHSAN_MAX || !MA_HOP_LE.test(value)) {
    fail([{ field: 'ksMa', message: 'Mã khách sạn không hợp lệ' }]);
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

/**
 * Query tab “Dịch vụ” của trang khách sạn: phân trang + lọc theo danh mục dịch vụ.
 * `dmdvks` rỗng ⇒ tất cả dịch vụ của khách sạn.
 */
function validateDichVuKhachSanQuery(query = {}) {
  const errors = [];

  const dmdvks = str(query.dmdvks);
  if (dmdvks.length > MA_DANH_MUC_MAX || (dmdvks && !MA_HOP_LE.test(dmdvks))) {
    errors.push({ field: 'dmdvks', message: 'Mã danh mục dịch vụ không hợp lệ' });
  }

  if (errors.length) fail(errors);

  return {
    ...parsePaging(query),
    dmdvks: dmdvks || null,
  };
}

module.exports = {
  validatePhongCongKhaiListQuery,
  validatePhongMaParam,
  validateKsMaParam,
  validateChiTietPhongQuery,
  validateDichVuKhachSanQuery,
  SO_NGAY_MAC_DINH,
};
