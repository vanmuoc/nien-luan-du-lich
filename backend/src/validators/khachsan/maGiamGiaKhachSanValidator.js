// src/validators/khachsan/maGiamGiaKhachSanValidator.js
const { AppError } = require('../../shared/errors/AppError');
const {
  str,
  optionalStr,
  checkRequiredText,
  readInt,
  readNumber,
  readBoolean,
  readDateTime,
} = require('../common');
const { parsePaging } = require('../../shared/utils/paging');

const MAX_SEARCH = 50;
const STATUSES = ['all', 'valid', 'invalid'];

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Mã trên URL: tối đa 10 ký tự (cột mgg_ks_ma varchar(10)). */
function validateMaGiamGiaKhachSanId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã giảm giá' }]);
  if (id.length > 10) fail([{ field: 'id', message: 'Mã giảm giá tối đa 10 ký tự' }]);
  return id;
}

function validateListQuery(query = {}) {
  const errors = [];
  const q = optionalStr(query.q);
  const status = str(query.status) || 'all';

  if (q && q.length > MAX_SEARCH) {
    errors.push({ field: 'q', message: `Từ khoá tìm kiếm tối đa ${MAX_SEARCH} ký tự` });
  }
  if (!STATUSES.includes(status)) {
    errors.push({ field: 'status', message: 'Trạng thái lọc không hợp lệ' });
  }
  if (errors.length) fail(errors);

  return { ...parsePaging(query), q, status };
}

/**
 * Chuẩn hoá body thêm/sửa. Chỉ trả các trường client thực sự gửi để service
 * merge với bản ghi hiện có khi cập nhật.
 */
function validateBody(body = {}, { requireName = true } = {}) {
  const errors = [];
  const payload = {};

  if (body.mgg_ks_ten !== undefined || requireName) {
    checkRequiredText(errors, 'mgg_ks_ten', body.mgg_ks_ten, 50);
    if (str(body.mgg_ks_ten)) payload.mgg_ks_ten = str(body.mgg_ks_ten);
  }

  if (body.mgg_ks_mota !== undefined) payload.mgg_ks_mota = optionalStr(body.mgg_ks_mota);
  if (body.mgg_ks_hinhanh !== undefined) payload.mgg_ks_hinhanh = optionalStr(body.mgg_ks_hinhanh);

  const trangthai = readBoolean(errors, 'mgg_ks_trangthai', body.mgg_ks_trangthai);
  if (trangthai !== undefined) payload.mgg_ks_trangthai = trangthai;

  const batDau = readDateTime(errors, 'mgg_ks_thoigianbatdau', body.mgg_ks_thoigianbatdau);
  if (batDau !== undefined) payload.mgg_ks_thoigianbatdau = batDau;

  const ketThuc = readDateTime(errors, 'mgg_ks_thoigianketthuc', body.mgg_ks_thoigianketthuc);
  if (ketThuc !== undefined) payload.mgg_ks_thoigianketthuc = ketThuc;

  const donToiThieu = readNumber(errors, 'mgg_ks_giatritoithieu', body.mgg_ks_giatritoithieu);
  if (donToiThieu !== undefined) payload.mgg_ks_giatritoithieu = donToiThieu;

  const conLai = readInt(errors, 'mgg_ks_soluongconlai', body.mgg_ks_soluongconlai);
  if (conLai !== undefined) payload.mgg_ks_soluongconlai = conLai;

  const banDau = readInt(errors, 'mgg_ks_soluongbandau', body.mgg_ks_soluongbandau, { min: 1 });
  if (banDau !== undefined) payload.mgg_ks_soluongbandau = banDau;

  const phanTram = readNumber(errors, 'mgg_ks_phantram', body.mgg_ks_phantram, { max: 100 });
  if (phanTram !== undefined) payload.mgg_ks_phantram = phanTram;

  const toiDaMoiLan = readNumber(
    errors,
    'mgg_ks_tiengiamtoidamoilan',
    body.mgg_ks_tiengiamtoidamoilan
  );
  if (toiDaMoiLan !== undefined) payload.mgg_ks_tiengiamtoidamoilan = toiDaMoiLan;

  if (errors.length) fail(errors);
  return payload;
}

module.exports = { validateMaGiamGiaKhachSanId, validateListQuery, validateBody };
