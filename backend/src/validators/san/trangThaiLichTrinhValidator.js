// src/validators/san/trangThaiLichTrinhValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, checkRequiredText } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');

const MAX_SEARCH = 50;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Mã trên URL: tối đa 10 ký tự (cột ttlt_ma varchar(10)). */
function validateTrangThaiLichTrinhId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã trạng thái lịch trình' }]);
  if (id.length > 10) fail([{ field: 'id', message: 'Mã trạng thái lịch trình tối đa 10 ký tự' }]);
  return id;
}

/** Query danh sách: page/pageSize + tìm theo mã hoặc tên. */
function validateTrangThaiLichTrinhListQuery(query = {}) {
  const errors = [];
  const q = optionalStr(query.q);
  if (q && q.length > MAX_SEARCH) {
    errors.push({ field: 'q', message: `Từ khoá tìm kiếm tối đa ${MAX_SEARCH} ký tự` });
  }
  if (errors.length) fail(errors);
  return { ...parsePaging(query), q };
}

/** Dữ liệu thêm/sửa. Mã do hệ thống sinh; icon lấy từ file upload. */
function validateTrangThaiLichTrinhCreate(body = {}) {
  const errors = [];
  const ten = body.ttlt_ten ?? body.TTLT_Ten;
  const mota = body.ttlt_mota ?? body.TTLT_MoTa;
  const icon = body.ttlt_icon ?? body.TTLT_Icon;

  checkRequiredText(errors, 'ttlt_ten', ten, 50);
  if (errors.length) fail(errors);

  const payload = { ttlt_ten: str(ten), ttlt_mota: optionalStr(mota) };
  // Chỉ ghi icon khi client thực sự gửi lên (tránh xoá ảnh cũ khi sửa)
  if (icon !== undefined) payload.ttlt_icon = optionalStr(icon);
  return payload;
}

module.exports = {
  validateTrangThaiLichTrinhId,
  validateTrangThaiLichTrinhListQuery,
  validateTrangThaiLichTrinhCreate,
};
