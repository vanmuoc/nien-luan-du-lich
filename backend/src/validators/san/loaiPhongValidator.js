// src/validators/san/loaiPhongValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, checkRequiredText } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');

const MAX_SEARCH = 50;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Mã trên URL: tối đa 10 ký tự (cột lp_ma varchar(10)). */
function validateLoaiPhongId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã loại phòng' }]);
  if (id.length > 10) fail([{ field: 'id', message: 'Mã loại phòng tối đa 10 ký tự' }]);
  return id;
}

/** Query danh sách: page/pageSize + tìm theo mã hoặc tên + lọc tỉnh → xã → khách sạn. */
function validateLoaiPhongListQuery(query = {}) {
  const errors = [];
  const q = optionalStr(query.q);
  const thMa = optionalStr(query.th_ma);
  const xaMa = optionalStr(query.xa_ma);
  const ksMa = optionalStr(query.ks_ma);

  if (q && q.length > MAX_SEARCH) {
    errors.push({ field: 'q', message: `Từ khoá tìm kiếm tối đa ${MAX_SEARCH} ký tự` });
  }
  if (thMa && thMa.length > 10) {
    errors.push({ field: 'th_ma', message: 'Mã tỉnh tối đa 10 ký tự' });
  }
  if (xaMa && xaMa.length > 10) {
    errors.push({ field: 'xa_ma', message: 'Mã xã tối đa 10 ký tự' });
  }
  if (ksMa && ksMa.length > 10) {
    errors.push({ field: 'ks_ma', message: 'Mã khách sạn tối đa 10 ký tự' });
  }
  if (errors.length) fail(errors);
  return { ...parsePaging(query), q, th_ma: thMa, xa_ma: xaMa, ks_ma: ksMa };
}

/** Dữ liệu thêm/sửa. Mã do hệ thống sinh. */
function validateLoaiPhongCreate(body = {}) {
  const errors = [];
  const ten = body.lp_ten ?? body.LP_Ten;
  const mota = body.lp_mota ?? body.LP_MoTa;

  checkRequiredText(errors, 'lp_ten', ten, 50);
  if (errors.length) fail(errors);

  return { lp_ten: str(ten), lp_mota: optionalStr(mota) };
}

module.exports = {
  validateLoaiPhongId,
  validateLoaiPhongListQuery,
  validateLoaiPhongCreate,
};
