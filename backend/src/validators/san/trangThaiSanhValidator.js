// src/validators/san/trangThaiSanhValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, checkRequiredText } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');

const MAX_SEARCH = 50;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Mã trên URL: tối đa 10 ký tự (cột tts_ma varchar(10)). */
function validateTrangThaiSanhId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã trạng thái sảnh' }]);
  if (id.length > 10) fail([{ field: 'id', message: 'Mã trạng thái sảnh tối đa 10 ký tự' }]);
  return id;
}

/** Query danh sách: page/pageSize + tìm theo mã hoặc tên. */
function validateTrangThaiSanhListQuery(query = {}) {
  const errors = [];
  const q = optionalStr(query.q);
  if (q && q.length > MAX_SEARCH) {
    errors.push({ field: 'q', message: `Từ khoá tìm kiếm tối đa ${MAX_SEARCH} ký tự` });
  }
  if (errors.length) fail(errors);
  return { ...parsePaging(query), q };
}

/** Dữ liệu thêm/sửa. Mã do hệ thống sinh. */
function validateTrangThaiSanhCreate(body = {}) {
  const errors = [];
  const ten = body.tts_ten ?? body.TTS_Ten;
  const mota = body.tts_mota ?? body.TTS_MoTa;

  checkRequiredText(errors, 'tts_ten', ten, 50);
  if (errors.length) fail(errors);

  return { tts_ten: str(ten), tts_mota: optionalStr(mota) };
}

module.exports = {
  validateTrangThaiSanhId,
  validateTrangThaiSanhListQuery,
  validateTrangThaiSanhCreate,
};
