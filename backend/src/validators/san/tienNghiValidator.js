// src/validators/san/tienNghiValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, checkRequiredText } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');

const MAX_SEARCH = 50;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Mã trên URL: tối đa 10 ký tự (cột tn_ma varchar(10)). */
function validateTienNghiId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã tiện nghi' }]);
  if (id.length > 10) fail([{ field: 'id', message: 'Mã tiện nghi tối đa 10 ký tự' }]);
  return id;
}

/** Query danh sách: page/pageSize + tìm theo mã hoặc tên + lọc tỉnh → xã → khách sạn. */
function validateTienNghiListQuery(query = {}) {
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

/**
 * Dữ liệu thêm/sửa. Mã do hệ thống sinh.
 * `tn_danhgia` không nhận từ client — giữ nguyên dữ liệu đánh giá hiện có.
 */
function validateTienNghiCreate(body = {}) {
  const errors = [];
  const ten = body.tn_ten ?? body.TN_Ten;
  const mota = body.tn_mota ?? body.TN_MoTa;

  checkRequiredText(errors, 'tn_ten', ten, 50);
  if (errors.length) fail(errors);

  return { tn_ten: str(ten), tn_mota: optionalStr(mota) };
}

module.exports = {
  validateTienNghiId,
  validateTienNghiListQuery,
  validateTienNghiCreate,
};
