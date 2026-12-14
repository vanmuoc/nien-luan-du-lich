// src/validators/khachsan/hinhAnhPhongValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, readBoolean, readInt } = require('../common');

const MAX_MOTA = 255;
const MAX_IMAGES_PER_REQUEST = 10;
const MAX_ORDER_ITEMS = 200;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Mã nghiệp vụ dạng chuỗi, cột varchar(10). */
function readCode(errors, field, raw, label) {
  const value = str(raw);
  if (!value) {
    errors.push({ field, message: `Thiếu ${label}` });
    return null;
  }
  if (value.length > 10) errors.push({ field, message: `${label} tối đa 10 ký tự` });
  return value;
}

/** Query `?phongMa=` khi đọc ảnh của phòng. */
function validatePhongQuery(query = {}) {
  const errors = [];
  const phongMa = readCode(errors, 'phongMa', query.phongMa, 'mã phòng');
  if (errors.length) fail(errors);
  return { phongMa };
}

/** Param `:id` của một ảnh phòng. */
function validateImageId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã ảnh phòng' }]);
  if (id.length > 10) fail([{ field: 'id', message: 'Mã ảnh phòng tối đa 10 ký tự' }]);
  return id;
}

/**
 * Đọc metadata JSON do FE gửi kèm theo thứ tự file.
 * Mỗi phần tử: `{ mota?: string, anhchinh?: boolean }`.
 */
function readMetadata(errors, raw) {
  if (raw === undefined || raw === null || raw === '') return [];
  if (typeof raw !== 'string') {
    errors.push({ field: 'metadata', message: 'Metadata phải là chuỗi JSON' });
    return [];
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    errors.push({ field: 'metadata', message: 'Metadata không phải JSON hợp lệ' });
    return [];
  }

  if (!Array.isArray(parsed)) {
    errors.push({ field: 'metadata', message: 'Metadata phải là mảng' });
    return [];
  }
  if (parsed.length > MAX_IMAGES_PER_REQUEST) {
    errors.push({
      field: 'metadata',
      message: `Mỗi lần thêm tối đa ${MAX_IMAGES_PER_REQUEST} ảnh`,
    });
  }

  return parsed.map((item, index) => {
    const mota = optionalStr(item?.mota);
    if (mota && mota.length > MAX_MOTA) {
      errors.push({
        field: `metadata[${index}].mota`,
        message: `Mô tả ảnh tối đa ${MAX_MOTA} ký tự`,
      });
    }
    return {
      mota,
      anhchinh: item?.anhchinh === true || item?.anhchinh === 'true',
    };
  });
}

/** Body thêm ảnh phòng (multipart): bắt buộc `phong_ma`, metadata tuỳ chọn. */
function validateAddBody(body = {}) {
  const errors = [];
  const phongMa = readCode(errors, 'phong_ma', body.phong_ma, 'mã phòng');
  const metadata = readMetadata(errors, body.metadata);
  if (errors.length) fail(errors);
  return { phong_ma: phongMa, metadata };
}

/** Body sửa mô tả/ảnh chính: phải gửi ít nhất một trường. */
function validateUpdateBody(body = {}) {
  const errors = [];
  const hasMota = body.haphong_mota !== undefined;
  const hasAnhChinh = body.haphong_anhchinh !== undefined;

  if (!hasMota && !hasAnhChinh) {
    errors.push({ field: 'body', message: 'Không có dữ liệu cần cập nhật' });
  }

  let mota;
  if (hasMota) {
    mota = optionalStr(body.haphong_mota);
    if (mota && mota.length > MAX_MOTA) {
      errors.push({ field: 'haphong_mota', message: `Mô tả ảnh tối đa ${MAX_MOTA} ký tự` });
    }
  }

  let anhChinh;
  if (hasAnhChinh) {
    anhChinh = readBoolean(errors, 'haphong_anhchinh', body.haphong_anhchinh);
  }

  if (errors.length) fail(errors);

  return {
    ...(hasMota ? { haphong_mota: mota } : {}),
    ...(hasAnhChinh ? { haphong_anhchinh: anhChinh } : {}),
  };
}

/** Body đổi thứ tự ảnh: `{ phongMa, items: [{ haphong_ma, haphong_sothutu }] }`. */
function validateOrderBody(body = {}) {
  const errors = [];
  const phongMa = readCode(errors, 'phongMa', body.phongMa, 'mã phòng');

  if (!Array.isArray(body.items) || body.items.length === 0) {
    errors.push({ field: 'items', message: 'Danh sách sắp xếp không được rỗng' });
    if (errors.length) fail(errors);
  }
  if (body.items.length > MAX_ORDER_ITEMS) {
    errors.push({ field: 'items', message: `Tối đa ${MAX_ORDER_ITEMS} ảnh mỗi lần` });
  }

  const items = body.items.map((item, index) => {
    const haphongMa = readCode(
      errors,
      `items[${index}].haphong_ma`,
      item?.haphong_ma,
      'mã ảnh phòng'
    );
    const soThuTu = readInt(errors, `items[${index}].haphong_sothutu`, item?.haphong_sothutu, {
      min: 0,
    });
    if (soThuTu === undefined) {
      errors.push({
        field: `items[${index}].haphong_sothutu`,
        message: 'Thiếu thứ tự ảnh',
      });
    }
    return { haphong_ma: haphongMa, haphong_sothutu: soThuTu };
  });

  if (errors.length) fail(errors);
  return { phongMa, items };
}

module.exports = {
  MAX_IMAGES_PER_REQUEST,
  validatePhongQuery,
  validateImageId,
  validateAddBody,
  validateUpdateBody,
  validateOrderBody,
};
