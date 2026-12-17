// src/validators/khachsan/hinhAnhKhachSanValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, readBoolean, readInt } = require('../common');

const MAX_MOTA = 255;
const MAX_IMAGES_PER_REQUEST = 10;
const MAX_ORDER_ITEMS = 200;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Param `:id` của một ảnh khách sạn (khớp `haks_ma varchar(10)`). */
function validateImageId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã ảnh khách sạn' }]);
  if (id.length > 10) fail([{ field: 'id', message: 'Mã ảnh khách sạn tối đa 10 ký tự' }]);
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

/** Body thêm ảnh khách sạn (multipart): `ks_ma` lấy từ token, chỉ có metadata. */
function validateAddBody(body = {}) {
  const errors = [];
  const metadata = readMetadata(errors, body.metadata);
  if (errors.length) fail(errors);
  return { metadata };
}

/** Body sửa mô tả/ảnh chính: phải gửi ít nhất một trường. */
function validateUpdateBody(body = {}) {
  const errors = [];
  const hasMota = body.haks_mota !== undefined;
  const hasAnhChinh = body.haks_anhchinh !== undefined;

  if (!hasMota && !hasAnhChinh) {
    errors.push({ field: 'body', message: 'Không có dữ liệu cần cập nhật' });
  }

  let mota;
  if (hasMota) {
    mota = optionalStr(body.haks_mota);
    if (mota && mota.length > MAX_MOTA) {
      errors.push({ field: 'haks_mota', message: `Mô tả ảnh tối đa ${MAX_MOTA} ký tự` });
    }
  }

  let anhChinh;
  if (hasAnhChinh) {
    anhChinh = readBoolean(errors, 'haks_anhchinh', body.haks_anhchinh);
  }

  if (errors.length) fail(errors);

  return {
    ...(hasMota ? { haks_mota: mota } : {}),
    ...(hasAnhChinh ? { haks_anhchinh: anhChinh } : {}),
  };
}

/** Body đổi thứ tự ảnh: `{ items: [{ haks_ma, haks_sothutu }] }`. */
function validateOrderBody(body = {}) {
  const errors = [];

  if (!Array.isArray(body.items) || body.items.length === 0) {
    errors.push({ field: 'items', message: 'Danh sách sắp xếp không được rỗng' });
    if (errors.length) fail(errors);
  }
  if (body.items.length > MAX_ORDER_ITEMS) {
    errors.push({ field: 'items', message: `Tối đa ${MAX_ORDER_ITEMS} ảnh mỗi lần` });
  }

  const items = body.items.map((item, index) => {
    const haksMa = str(item?.haks_ma);
    if (!haksMa) {
      errors.push({ field: `items[${index}].haks_ma`, message: 'Thiếu mã ảnh khách sạn' });
    } else if (haksMa.length > 10) {
      errors.push({
        field: `items[${index}].haks_ma`,
        message: 'Mã ảnh khách sạn tối đa 10 ký tự',
      });
    }

    const soThuTu = readInt(errors, `items[${index}].haks_sothutu`, item?.haks_sothutu, {
      min: 0,
    });
    if (soThuTu === undefined) {
      errors.push({
        field: `items[${index}].haks_sothutu`,
        message: 'Thiếu thứ tự ảnh',
      });
    }
    return { haks_ma: haksMa, haks_sothutu: soThuTu };
  });

  if (errors.length) fail(errors);
  return { items };
}

module.exports = {
  MAX_IMAGES_PER_REQUEST,
  validateImageId,
  validateAddBody,
  validateUpdateBody,
  validateOrderBody,
};
