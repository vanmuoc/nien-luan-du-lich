// src/validators/san/nganhDichVuValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, checkRequiredText } = require('../common');

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

function pick(body, key, legacy) {
  if (Object.prototype.hasOwnProperty.call(body, key)) return body[key];
  if (legacy && Object.prototype.hasOwnProperty.call(body, legacy)) return body[legacy];
  return undefined;
}

function validateNganhDichVuId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã ngành dịch vụ' }]);
  if (id.length > 10) fail([{ field: 'id', message: 'Mã ngành dịch vụ tối đa 10 ký tự' }]);
  return id;
}

/** Body thêm/sửa ngành dịch vụ. Mã do hệ thống sinh, không nhận từ client. */
function validateNganhDichVuBody(body = {}) {
  const errors = [];
  const ten = pick(body, 'ndv_ten', 'NDV_Ten');
  const mota = pick(body, 'ndv_mota', 'NDV_MoTa');
  const icon = pick(body, 'ndv_icon', 'NDV_Icon');
  const cha = pick(body, 'ndv_cha', 'NDV_Cha');

  checkRequiredText(errors, 'ndv_ten', ten, 50);

  const parent = optionalStr(cha);
  if (parent && parent.length > 10) {
    errors.push({ field: 'ndv_cha', message: 'Mã ngành cha tối đa 10 ký tự' });
  }

  if (errors.length) fail(errors);

  return {
    ndv_ten: str(ten),
    ndv_mota: optionalStr(mota),
    ndv_icon: optionalStr(icon),
    ndv_cha: parent,
  };
}

module.exports = { validateNganhDichVuId, validateNganhDichVuBody };
