// src/validators/khachsan/dichVuKSHinhAnhValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, readInt, readBoolean } = require('../common');

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Mã ảnh, cột varchar(10). */
function validateDichVuKSHinhAnhId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã ảnh' }]);
  if (id.length > 10) fail([{ field: 'id', message: 'Mã ảnh tối đa 10 ký tự' }]);
  return id;
}

/** Body thêm/sửa ảnh; `dvksha_link` do middleware upload hoặc client gửi. */
function validateDichVuKSHinhAnhBody(body = {}) {
  const errors = [];
  const link = optionalStr(body.dvksha_link);
  if (!link) errors.push({ field: 'dvksha_link', message: 'Thiếu đường dẫn ảnh' });

  const sothutu = readInt(errors, 'dvksha_sothutu', body.dvksha_sothutu, { min: 0 });
  const anhchinh = readBoolean(errors, 'dvksha_anhchinh', body.dvksha_anhchinh);

  if (errors.length) fail(errors);

  return {
    dvksha_link: link,
    dvksha_mota: optionalStr(body.dvksha_mota),
    dvksha_sothutu: sothutu ?? 0,
    dvksha_anhchinh: anhchinh ?? false,
  };
}

module.exports = { validateDichVuKSHinhAnhId, validateDichVuKSHinhAnhBody };
