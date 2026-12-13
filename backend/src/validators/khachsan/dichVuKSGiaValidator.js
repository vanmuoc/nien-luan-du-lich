// src/validators/khachsan/dichVuKSGiaValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, readNumber, readDateTime } = require('../common');

// numeric(15,2) ⇒ tối đa 13 chữ số phần nguyên.
const MAX_MONEY = 9999999999999.99;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Mã mốc giá, cột varchar(10). */
function validateDichVuKSGiaId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã giá' }]);
  if (id.length > 10) fail([{ field: 'id', message: 'Mã giá tối đa 10 ký tự' }]);
  return id;
}

/** Body thêm/sửa mốc giá; thiếu `gdv_thoidiem` ⇒ service dùng thời điểm hiện tại. */
function validateDichVuKSGiaBody(body = {}) {
  const errors = [];
  const gia = readNumber(errors, 'gdv_gia', body.gdv_gia, { min: 0, max: MAX_MONEY });
  if (gia === undefined) errors.push({ field: 'gdv_gia', message: 'Bắt buộc nhập giá' });

  const thoidiem = readDateTime(errors, 'gdv_thoidiem', body.gdv_thoidiem);

  if (errors.length) fail(errors);

  return { gdv_gia: gia, gdv_thoidiem: thoidiem ?? null };
}

module.exports = { validateDichVuKSGiaId, validateDichVuKSGiaBody };
