// src/validators/khachsan/tienNghiPhongValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr } = require('../common');

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Mã nghiệp vụ dạng chuỗi, cột varchar(10). */
function readCode(errors, field, raw, label) {
  const value = str(raw);
  if (!value) {
    errors.push({ field, message: `Thiếu ${label}` });
  } else if (value.length > 10) {
    errors.push({ field, message: `${label} tối đa 10 ký tự` });
  }
  return value;
}

function readInt(errors, field, raw, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  const value = Number(raw);
  if (!Number.isInteger(value)) {
    errors.push({ field, message: 'Phải là số nguyên' });
    return 0;
  }
  if (value < min || value > max) {
    errors.push({ field, message: `Phải nằm trong khoảng ${min} - ${max}` });
  }
  return value;
}

/** Query `?phongMa=` khi đọc hoặc xóa tiện nghi của phòng. */
function validatePhongQuery(query = {}) {
  const errors = [];
  const phongMa = readCode(errors, 'phongMa', query.phongMa, 'mã phòng');
  if (errors.length) fail(errors);
  return { phongMa };
}

/** Query xóa: bắt buộc `phongMa` và `tnMa`. */
function validateRemoveQuery(query = {}) {
  const errors = [];
  const phongMa = readCode(errors, 'phongMa', query.phongMa, 'mã phòng');
  const tnMa = readCode(errors, 'tnMa', query.tnMa, 'mã tiện nghi');
  if (errors.length) fail(errors);
  return { phongMa, tnMa };
}

/** Body thêm ảnh/chi tiết tiện nghi (multipart). */
function validateAddImageBody(body = {}) {
  const errors = [];
  const tnMa = readCode(errors, 'tn_ma', body.tn_ma, 'mã tiện nghi');
  const phongMa = readCode(errors, 'phong_ma', body.phong_ma, 'mã phòng');

  const anhChinh = body.pha_anhchinh;
  const isAnhChinh = anhChinh === true || anhChinh === 'true' || anhChinh === '1';

  if (body.metadata !== undefined && body.metadata !== '' && typeof body.metadata !== 'string') {
    errors.push({ field: 'metadata', message: 'Metadata phải là chuỗi JSON' });
  }

  if (errors.length) fail(errors);

  return {
    tn_ma: tnMa,
    phong_ma: phongMa,
    pha_mota: optionalStr(body.pha_mota),
    pha_anhchinh: isAnhChinh,
    metadata: body.metadata || '',
  };
}

/** Body đổi thứ tự tiện nghi: { phongMa, items: [{ tn_ma, tn_sothutu }] }. */
function validateAmenityOrder(body = {}) {
  const errors = [];
  const phongMa = readCode(errors, 'phongMa', body.phongMa, 'mã phòng');
  if (!Array.isArray(body.items) || body.items.length === 0) {
    errors.push({ field: 'items', message: 'Danh sách sắp xếp không được rỗng' });
    if (errors.length) fail(errors);
  }

  const items = body.items.map((item, index) => ({
    tn_ma: readCode(errors, `items[${index}].tn_ma`, item?.tn_ma, 'mã tiện nghi'),
    tn_sothutu: readInt(errors, `items[${index}].tn_sothutu`, item?.tn_sothutu, { min: 0 }),
  }));

  if (errors.length) fail(errors);
  return { phongMa, items };
}

/** Body đổi thứ tự ảnh: { phongMa, tnMa, items: [{ pha_link, pha_sothutu, pha_anhchinh }] }. */
function validateImageOrder(body = {}) {
  const errors = [];
  const phongMa = readCode(errors, 'phongMa', body.phongMa, 'mã phòng');
  const tnMa = readCode(errors, 'tnMa', body.tnMa, 'mã tiện nghi');
  if (!Array.isArray(body.items) || body.items.length === 0) {
    errors.push({ field: 'items', message: 'Danh sách sắp xếp không được rỗng' });
    if (errors.length) fail(errors);
  }

  const items = body.items.map((item, index) => ({
    pha_link: optionalStr(item?.pha_link),
    pha_sothutu: readInt(errors, `items[${index}].pha_sothutu`, item?.pha_sothutu, { min: 0 }),
    pha_anhchinh: item?.pha_anhchinh === true || item?.pha_anhchinh === 'true',
  }));

  if (errors.length) fail(errors);
  return { phongMa, tnMa, items };
}

module.exports = {
  validatePhongQuery,
  validateRemoveQuery,
  validateAddImageBody,
  validateAmenityOrder,
  validateImageOrder,
};
