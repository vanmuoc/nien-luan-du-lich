// src/validators/san/maGiamGiaSanValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, checkRequiredText } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');

const MAX_SEARCH = 50;
const STATUSES = ['all', 'valid', 'invalid'];

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Đọc giá trị theo cả snake_case (chuẩn) và PascalCase (client cũ). */
function pick(body, key, legacy) {
  if (Object.prototype.hasOwnProperty.call(body, key)) return body[key];
  if (legacy && Object.prototype.hasOwnProperty.call(body, legacy)) return body[legacy];
  return undefined;
}

/** Mã trên URL: tối đa 10 ký tự (cột mgg_san_ma varchar(10)). */
function validateVoucherId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã giảm giá' }]);
  if (id.length > 10) fail([{ field: 'id', message: 'Mã giảm giá tối đa 10 ký tự' }]);
  return id;
}

function validateVoucherListQuery(query = {}) {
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

/** Số nguyên không âm; trả null nếu không gửi. */
function readInt(errors, field, raw) {
  if (raw === undefined || raw === null || raw === '') return undefined;
  const value = Number(raw);
  if (!Number.isFinite(value) || !Number.isInteger(value) || value < 0) {
    errors.push({ field, message: 'Phải là số nguyên không âm' });
    return undefined;
  }
  return value;
}

/** Số thực không âm; trả null nếu không gửi. */
function readNumber(errors, field, raw) {
  if (raw === undefined || raw === null || raw === '') return undefined;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) {
    errors.push({ field, message: 'Phải là số không âm' });
    return undefined;
  }
  return value;
}

/**
 * `datetime-local` (YYYY-MM-DDTHH:mm) → chuỗi cho cột `timestamp without time zone`.
 * Giữ nguyên giờ tường (không đổi múi giờ) để đọc lại đúng giờ người dùng nhập.
 * Chuỗi rỗng → null.
 */
function readDate(errors, field, raw) {
  if (raw === undefined) return undefined;
  if (raw === null || raw === '') return null;

  const text = String(raw).trim().replace('T', ' ');
  const date = new Date(text.replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) {
    errors.push({ field, message: 'Thời gian không hợp lệ' });
    return undefined;
  }

  // Bỏ phần múi giờ nếu client gửi kèm (Z hoặc +07:00)
  const match = text.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})(:\d{2})?/);
  if (!match) {
    errors.push({ field, message: 'Thời gian không hợp lệ' });
    return undefined;
  }
  return `${match[1]} ${match[2]}${match[3] || ':00'}`;
}

function readBoolean(errors, field, raw) {
  if (raw === undefined) return undefined;
  if (typeof raw === 'boolean') return raw;
  if (raw === 'true' || raw === '1' || raw === 1) return true;
  if (raw === 'false' || raw === '0' || raw === 0) return false;
  errors.push({ field, message: 'Giá trị đúng/sai không hợp lệ' });
  return undefined;
}

/**
 * Chuẩn hoá body thêm/sửa. Chỉ trả các trường client thực sự gửi để service
 * merge với bản ghi hiện có khi cập nhật (tránh ghi đè bằng giá trị mặc định).
 */
function validateVoucherBody(body = {}, { requireName = true } = {}) {
  const errors = [];
  const payload = {};

  const ten = pick(body, 'mgg_san_ten', 'MGG_San_Ten');
  if (ten !== undefined || requireName) {
    checkRequiredText(errors, 'mgg_san_ten', ten, 50);
    if (str(ten)) payload.mgg_san_ten = str(ten);
  }

  const mota = pick(body, 'mgg_san_mota', 'MGG_San_Mota');
  if (mota !== undefined) payload.mgg_san_mota = optionalStr(mota);

  const hinhanh = pick(body, 'mgg_san_hinhanh', 'MGG_San_HinhAnh');
  if (hinhanh !== undefined) payload.mgg_san_hinhanh = optionalStr(hinhanh);

  const trangthai = readBoolean(errors, 'mgg_san_trangthai', pick(body, 'mgg_san_trangthai', 'MGG_San_TrangThai'));
  if (trangthai !== undefined) payload.mgg_san_trangthai = trangthai;

  const batdau = readDate(errors, 'mgg_san_thoidiembatdau', pick(body, 'mgg_san_thoidiembatdau', 'MGG_San_ThoiDiemBatDau'));
  if (batdau !== undefined) payload.mgg_san_thoidiembatdau = batdau;

  const ketthuc = readDate(errors, 'mgg_san_thoidiemketthuc', pick(body, 'mgg_san_thoidiemketthuc', 'MGG_San_ThoiDiemKetThuc'));
  if (ketthuc !== undefined) payload.mgg_san_thoidiemketthuc = ketthuc;

  const donToiThieu = readNumber(errors, 'mgg_san_giatridontoithieu', pick(body, 'mgg_san_giatridontoithieu', 'MGG_San_GiaTriDonToiThieu'));
  if (donToiThieu !== undefined) payload.mgg_san_giatridontoithieu = donToiThieu;

  const conLai = readInt(errors, 'mgg_san_soluongconlai', pick(body, 'mgg_san_soluongconlai', 'MGG_San_SoLuongConLai'));
  if (conLai !== undefined) payload.mgg_san_soluongconlai = conLai;

  const banDau = readInt(errors, 'mgg_san_soluongbandau', pick(body, 'mgg_san_soluongbandau', 'MGG_San_SoLuongBanDau'));
  if (banDau !== undefined) payload.mgg_san_soluongbandau = banDau;

  const phanTram = readNumber(errors, 'mgg_san_phantramgiam', pick(body, 'mgg_san_phantramgiam', 'MGG_San_PhanTramGiam'));
  if (phanTram !== undefined) {
    if (phanTram > 100) {
      errors.push({ field: 'mgg_san_phantramgiam', message: 'Phần trăm giảm tối đa 100' });
    } else {
      payload.mgg_san_phantramgiam = phanTram;
    }
  }

  const toiDaMoiLan = readNumber(errors, 'mgg_san_sotiengiamtoidamoilan', pick(body, 'mgg_san_sotiengiamtoidamoilan', 'MGG_San_SoTienToiDaMoiLan'));
  if (toiDaMoiLan !== undefined) payload.mgg_san_sotiengiamtoidamoilan = toiDaMoiLan;

  if (errors.length) fail(errors);
  return payload;
}

module.exports = {
  validateVoucherId,
  validateVoucherListQuery,
  validateVoucherBody,
};
