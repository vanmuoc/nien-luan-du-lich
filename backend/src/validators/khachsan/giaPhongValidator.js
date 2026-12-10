// src/validators/khachsan/giaPhongValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, readNumber, readDate } = require('../common');

const MAX_DOT_NAME = 100;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Mã phòng: varchar(10). */
function readPhongMa(errors, raw) {
  const value = str(raw);
  if (!value) errors.push({ field: 'phongMa', message: 'Thiếu mã phòng' });
  else if (value.length > 10) errors.push({ field: 'phongMa', message: 'Mã phòng tối đa 10 ký tự' });
  return value;
}

function readKgMa(errors, field, raw) {
  const value = str(raw);
  if (!value) errors.push({ field, message: 'Thiếu mã khung giờ' });
  else if (value.length > 10) errors.push({ field, message: 'Mã khung giờ tối đa 10 ký tự' });
  return value;
}

/** Danh sách mức giá theo khung giờ: [{ kg_ma, gp_giathue }]. */
function readChiTiet(errors, raw, field = 'dataArray') {
  if (!Array.isArray(raw) || raw.length === 0) {
    errors.push({ field, message: 'Cần ít nhất một mức giá' });
    return [];
  }

  return raw.map((item, index) => ({
    kg_ma: readKgMa(errors, `${field}[${index}].kg_ma`, item?.kg_ma),
    gp_giathue: readNumber(errors, `${field}[${index}].gp_giathue`, item?.gp_giathue),
  }));
}

/** Query `?phongMa=` khi đọc cấu hình giá. */
function validateCauHinhQuery(query = {}) {
  const errors = [];
  const phongMa = readPhongMa(errors, query.phongMa);
  if (errors.length) fail(errors);
  return { phongMa };
}

/** Query `?phongMa=&tenDot=` khi xóa đợt giá. */
function validateDeleteQuery(query = {}) {
  const errors = [];
  const phongMa = readPhongMa(errors, query.phongMa);
  const tenDot = optionalStr(query.tenDot);
  if (!tenDot) errors.push({ field: 'tenDot', message: 'Thiếu tên đợt giá' });
  else if (tenDot.length > MAX_DOT_NAME) {
    errors.push({ field: 'tenDot', message: `Tên đợt tối đa ${MAX_DOT_NAME} ký tự` });
  }
  if (errors.length) fail(errors);
  return { phongMa, tenDot };
}

/** Body lưu giá mặc định: { phongMa, dataArray, ngayBatDau }. */
function validateMacDinhBody(body = {}) {
  const errors = [];
  const phongMa = readPhongMa(errors, body.phongMa);
  const dataArray = readChiTiet(errors, body.dataArray);
  const ngayBatDau = readDate(errors, 'ngayBatDau', body.ngayBatDau);
  if (!ngayBatDau) errors.push({ field: 'ngayBatDau', message: 'Thiếu ngày bắt đầu áp dụng' });
  if (errors.length) fail(errors);
  return { phongMa, dataArray, ngayBatDau };
}

/** Body lưu đợt giá: { phongMa, data: { ten_dot, ngay_bat_dau, ngay_ket_thuc, chi_tiet } }. */
function validateDotGiaBody(body = {}) {
  const errors = [];
  const phongMa = readPhongMa(errors, body.phongMa);
  const data = body.data || {};

  const tenDot = optionalStr(data.ten_dot);
  if (!tenDot) errors.push({ field: 'data.ten_dot', message: 'Thiếu tên đợt giá' });
  else if (tenDot.length > MAX_DOT_NAME) {
    errors.push({ field: 'data.ten_dot', message: `Tên đợt tối đa ${MAX_DOT_NAME} ký tự` });
  }

  const ngayBatDau = readDate(errors, 'data.ngay_bat_dau', data.ngay_bat_dau);
  const ngayKetThuc = readDate(errors, 'data.ngay_ket_thuc', data.ngay_ket_thuc);
  if (!ngayBatDau) errors.push({ field: 'data.ngay_bat_dau', message: 'Thiếu ngày bắt đầu' });
  if (!ngayKetThuc) errors.push({ field: 'data.ngay_ket_thuc', message: 'Thiếu ngày kết thúc' });

  const chiTiet = readChiTiet(errors, data.chi_tiet, 'data.chi_tiet');
  if (errors.length) fail(errors);

  return {
    phongMa,
    data: { ten_dot: tenDot, ngay_bat_dau: ngayBatDau, ngay_ket_thuc: ngayKetThuc, chi_tiet: chiTiet },
  };
}

module.exports = {
  validateCauHinhQuery,
  validateDeleteQuery,
  validateMacDinhBody,
  validateDotGiaBody,
};
