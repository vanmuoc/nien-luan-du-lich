// src/validators/san/phiChiecKhauValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str } = require('../common');

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

function validateCategoryId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã ngành dịch vụ' }]);
  if (id.length > 10) fail([{ field: 'id', message: 'Mã ngành dịch vụ tối đa 10 ký tự' }]);
  return id;
}

/** Body cập nhật phí: bắt buộc phần trăm trong khoảng 0–100. */
function validateFeeBody(body = {}) {
  const raw = body.pcks_phantram ?? body.PCKS_PhanTram;
  const value = Number(raw);
  if (raw === undefined || raw === null || raw === '') {
    fail([{ field: 'pcks_phantram', message: 'Bắt buộc nhập phần trăm chiết khấu' }]);
  }
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    fail([{ field: 'pcks_phantram', message: 'Phần trăm chiết khấu phải trong khoảng 0–100' }]);
  }
  return { pcks_phantram: value };
}

module.exports = { validateCategoryId, validateFeeBody };
