// src/validators/khachsan/danhGiaKSValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { parsePaging } = require('../../shared/utils/paging');
const { str } = require('../common');

/** Hai loại nhận xét phòng/dịch vụ được phản hồi qua route cũ. */
const LOAI_DANH_GIA = ['phong', 'dichvu'];
/** Bốn loại có trong danh sách nhận xét (thêm 2 tiêu chí khách sạn — DG-11). */
const LOAI_NHAN_XET = ['phong', 'dichvu', 'vesinh', 'phucvu'];
const MA_MAU = /^[A-Za-z0-9_]{1,10}$/;
const MAX_PHAN_HOI = 1000;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** `:loai` trên URL — `phong` hoặc `dichvu`. */
function validateLoaiDanhGia(raw) {
  const loai = str(raw);
  if (!LOAI_DANH_GIA.includes(loai)) {
    fail([{ field: 'loai', message: 'Loại nhận xét không hợp lệ' }]);
  }
  return loai;
}

/** `:loai` trên URL của route tiêu chí — `vesinh` hoặc `phucvu`. */
function validateLoaiTieuChi(raw) {
  const loai = str(raw).toLowerCase();
  if (loai !== 'vesinh' && loai !== 'phucvu') {
    fail([{ field: 'loai', message: 'Chỉ phản hồi được vệ sinh hoặc phục vụ' }]);
  }
  return loai;
}

/** `:maDoiTuong` trên URL — mã phòng hoặc mã dịch vụ. */
function validateMaDoiTuong(raw) {
  const ma = str(raw);
  if (!MA_MAU.test(ma)) {
    fail([{ field: 'maDoiTuong', message: 'Mã đối tượng không hợp lệ' }]);
  }
  return ma;
}

/**
 * Danh sách nhận xét của khách sạn: phân trang + lọc loại (4 loại) + số sao + chưa phản hồi.
 * `loai`/`sao` = `all` (hoặc rỗng) nghĩa là không lọc.
 */
function validateDanhGiaKSQuery(query = {}) {
  const errors = [];

  const loaiRaw = str(query.loai);
  const loai = !loaiRaw || loaiRaw === 'all' ? null : loaiRaw;
  if (loai && !LOAI_NHAN_XET.includes(loai)) {
    errors.push({ field: 'loai', message: 'Loại nhận xét không hợp lệ' });
  }

  const saoRaw = str(query.sao);
  let sao = null;
  if (saoRaw && saoRaw !== 'all') {
    const so = Number(saoRaw);
    if (!Number.isInteger(so) || so < 1 || so > 5) {
      errors.push({ field: 'sao', message: 'Số sao phải từ 1 đến 5' });
    } else {
      sao = so;
    }
  }

  const chuaRaw = str(query.chua_phan_hoi).toLowerCase();
  const chuaPhanHoi = chuaRaw === '1' || chuaRaw === 'true';

  if (errors.length) fail(errors);
  return { ...parsePaging(query), loai, sao, chuaPhanHoi };
}

/** Body phản hồi: bắt buộc, tối đa `MAX_PHAN_HOI` ký tự. */
function validatePhanHoiBody(body = {}) {
  const errors = [];
  const phanHoi = str(body.phan_hoi ?? body.phanHoi);

  if (!phanHoi) {
    errors.push({ field: 'phan_hoi', message: 'Bắt buộc nhập nội dung phản hồi' });
  } else if (phanHoi.length > MAX_PHAN_HOI) {
    errors.push({ field: 'phan_hoi', message: `Phản hồi tối đa ${MAX_PHAN_HOI} ký tự` });
  }

  if (errors.length) fail(errors);
  return { phan_hoi: phanHoi };
}

module.exports = {
  LOAI_DANH_GIA,
  LOAI_NHAN_XET,
  MAX_PHAN_HOI,
  validateLoaiDanhGia,
  validateLoaiTieuChi,
  validateMaDoiTuong,
  validateDanhGiaKSQuery,
  validatePhanHoiBody,
};
