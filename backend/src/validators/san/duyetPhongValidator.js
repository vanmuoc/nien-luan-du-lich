// src/validators/san/duyetPhongValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');

const MAX_SEARCH = 50;
const MAX_FEEDBACK = 2000;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

function validatePhongId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã phòng' }]);
  if (id.length > 10) fail([{ field: 'id', message: 'Mã phòng tối đa 10 ký tự' }]);
  return id;
}

function validateDuyetPhongListQuery(query = {}) {
  const errors = [];
  const q = optionalStr(query.q);
  const status = optionalStr(query.status);
  const thMa = optionalStr(query.th_ma);
  const xaMa = optionalStr(query.xa_ma);
  const ksMa = optionalStr(query.ks_ma);

  if (q && q.length > MAX_SEARCH) {
    errors.push({ field: 'q', message: `Từ khoá tìm kiếm tối đa ${MAX_SEARCH} ký tự` });
  }
  if (status && status.length > 10) {
    errors.push({ field: 'status', message: 'Mã trạng thái tối đa 10 ký tự' });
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

  return { ...parsePaging(query), q, status, th_ma: thMa, xa_ma: xaMa, ks_ma: ksMa };
}

function validateDuyetPhongBody(body = {}) {
  const errors = [];
  const status = str(body.ttdp_ma);
  const feedback = optionalStr(body.phan_hoi_san);

  if (!status) {
    errors.push({ field: 'ttdp_ma', message: 'Bắt buộc chọn trạng thái duyệt' });
  } else if (status.length > 10) {
    errors.push({ field: 'ttdp_ma', message: 'Mã trạng thái tối đa 10 ký tự' });
  }

  if (feedback && feedback.length > MAX_FEEDBACK) {
    errors.push({ field: 'phan_hoi_san', message: `Phản hồi tối đa ${MAX_FEEDBACK} ký tự` });
  }
  if (errors.length) fail(errors);

  return { ttdp_ma: status, phan_hoi_san: feedback };
}

module.exports = { validatePhongId, validateDuyetPhongListQuery, validateDuyetPhongBody };
