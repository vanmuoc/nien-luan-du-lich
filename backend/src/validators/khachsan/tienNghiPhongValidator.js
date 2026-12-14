// src/validators/khachsan/tienNghiPhongValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr } = require('../common');

const MAX_AMENITIES_PER_REQUEST = 50;
const MAX_IMAGES_PER_AMENITY = 10;
const MAX_ROOMS_PER_REQUEST = 200;
const MAX_LINK = 500;
const MAX_MOTA = 255;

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

/**
 * Đọc danh sách tiện nghi kèm ảnh (dùng chung cho phòng đơn và nhiều phòng).
 * Trả `{ amenities }`, đẩy lỗi chi tiết vào `errors`.
 */
function readAmenities(errors, raw) {
  if (!Array.isArray(raw) || raw.length === 0) {
    errors.push({ field: 'amenities', message: 'Chọn ít nhất một tiện nghi' });
    return [];
  }
  if (raw.length > MAX_AMENITIES_PER_REQUEST) {
    errors.push({
      field: 'amenities',
      message: `Mỗi lần chỉ thêm tối đa ${MAX_AMENITIES_PER_REQUEST} tiện nghi`,
    });
  }

  const seen = new Set();
  const amenities = raw.map((amenity, index) => {
    const tnMa = readCode(errors, `amenities[${index}].tn_ma`, amenity?.tn_ma, 'mã tiện nghi');
    if (tnMa && seen.has(tnMa)) {
      errors.push({
        field: `amenities[${index}].tn_ma`,
        message: 'Tiện nghi bị lặp trong cùng một lần lưu',
      });
    }
    if (tnMa) seen.add(tnMa);

    const rawImages = amenity?.images;
    if (rawImages !== undefined && rawImages !== null && !Array.isArray(rawImages)) {
      errors.push({
        field: `amenities[${index}].images`,
        message: 'Danh sách ảnh không hợp lệ',
      });
    }
    const list = Array.isArray(rawImages) ? rawImages : [];
    if (list.length > MAX_IMAGES_PER_AMENITY) {
      errors.push({
        field: `amenities[${index}].images`,
        message: `Mỗi tiện nghi tối đa ${MAX_IMAGES_PER_AMENITY} ảnh`,
      });
    }

    const images = list.map((image, imageIndex) => {
      const linkField = `amenities[${index}].images[${imageIndex}].link`;
      const link = optionalStr(image?.link);
      if (!link) {
        errors.push({ field: linkField, message: 'Thiếu đường dẫn ảnh' });
      } else if (!link.startsWith('/uploads/')) {
        errors.push({ field: linkField, message: 'Đường dẫn ảnh phải bắt đầu bằng /uploads/' });
      } else if (link.length > MAX_LINK) {
        errors.push({ field: linkField, message: `Đường dẫn ảnh tối đa ${MAX_LINK} ký tự` });
      }

      const mota = optionalStr(image?.mota);
      if (mota && mota.length > MAX_MOTA) {
        errors.push({
          field: `amenities[${index}].images[${imageIndex}].mota`,
          message: `Mô tả ảnh tối đa ${MAX_MOTA} ký tự`,
        });
      }

      return {
        link,
        mota,
        anhchinh: image?.anhchinh === true || image?.anhchinh === 'true',
      };
    });

    return { tn_ma: tnMa, images };
  });

  return amenities;
}

/**
 * Body thêm **nhiều tiện nghi** cùng lúc cho phòng đã tạo:
 * `{ phong_ma, amenities: [{ tn_ma, images: [{ link, mota, anhchinh }] }] }`.
 * Ảnh đã được upload trước qua `POST /phong/upload-image`.
 */
function validateBulkAddBody(body = {}) {
  const errors = [];
  const phongMa = readCode(errors, 'phong_ma', body.phong_ma, 'mã phòng');
  const amenities = readAmenities(errors, body.amenities);

  if (errors.length) fail(errors);
  return { phong_ma: phongMa, amenities };
}

/** Danh sách mã phòng dạng mảng hoặc chuỗi phân cách dấu phẩy (query/JSON). */
function readPhongMas(errors, raw, field = 'phongMas') {
  let list = raw;
  if (typeof raw === 'string') list = raw.split(',');
  const cleaned = (Array.isArray(list) ? list : [])
    .map((item) => str(item))
    .filter(Boolean);

  if (cleaned.length === 0) {
    errors.push({ field, message: 'Chưa chọn phòng' });
    return [];
  }
  if (cleaned.length > MAX_ROOMS_PER_REQUEST) {
    errors.push({
      field,
      message: `Mỗi lần chỉ áp dụng tối đa ${MAX_ROOMS_PER_REQUEST} phòng`,
    });
  }
  if (new Set(cleaned).size !== cleaned.length) {
    errors.push({ field, message: 'Danh sách phòng bị lặp' });
  }
  cleaned.forEach((ma, index) => {
    if (ma.length > 10) {
      errors.push({ field: `${field}[${index}]`, message: 'mã phòng tối đa 10 ký tự' });
    }
  });
  return cleaned;
}

/**
 * Body thêm nhiều tiện nghi cho **nhiều phòng**:
 * `{ phongMas: [...], amenities: [{ tn_ma, images: [...] }] }`.
 */
function validateBulkRoomsBody(body = {}) {
  const errors = [];
  const phongMas = readPhongMas(errors, body.phongMas);
  const amenities = readAmenities(errors, body.amenities);

  if (errors.length) fail(errors);
  return { phongMas, amenities };
}

/** Query tổng hợp tiện nghi của nhiều phòng: `?phongMas=P1,P2`. */
function validateSummaryQuery(query = {}) {
  const errors = [];
  const phongMas = readPhongMas(errors, query.phongMas);
  if (errors.length) fail(errors);
  return { phongMas };
}

module.exports = {
  validatePhongQuery,
  validateRemoveQuery,
  validateAddImageBody,
  validateBulkAddBody,
  validateBulkRoomsBody,
  validateSummaryQuery,
  validateAmenityOrder,
  validateImageOrder,
  MAX_ROOMS_PER_REQUEST,
  MAX_AMENITIES_PER_REQUEST,
  MAX_IMAGES_PER_AMENITY,
};

