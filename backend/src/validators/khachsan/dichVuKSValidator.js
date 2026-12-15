// src/validators/khachsan/dichVuKSValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, checkRequiredText, readInt, readNumber } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');

const MAX_SEARCH = 50;
const MAX_CODE = 10;
const MAX_KHU = 50;
// Số ngày xem tồn: cùng trần với `validateChiTietPhongQuery` để hai cửa sổ khớp nhau.
const MAX_SO_NGAY_TON = 30;
const SO_NGAY_TON_MAC_DINH = 7;
// Trần số lượt/ngày (cột integer): chặn trước để không rơi vào lỗi tràn số của PostgreSQL.
const MAX_SO_LUOT = 2147483647;
// numeric(15,2) ⇒ tối đa 13 chữ số phần nguyên (giống dichVuKSGiaValidator).
const MAX_MONEY = 9999999999999.99;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Mã nghiệp vụ dạng chuỗi, cột varchar(10). */
function validateDichVuKSId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã dịch vụ' }]);
  if (id.length > MAX_CODE) fail([{ field: 'id', message: 'Mã dịch vụ tối đa 10 ký tự' }]);
  return id;
}

/** Query danh sách phân trang + tìm kiếm + lọc theo khu/danh mục. */
function validateDichVuKSListQuery(query = {}) {
  const errors = [];
  const q = optionalStr(query.q);
  const khuMa = optionalStr(query.khuMa);
  const dmdvksMa = optionalStr(query.dmdvksMa);
  const rawChuaPhanLoai = str(query.chuaPhanLoai).toLowerCase();
  const chuaPhanLoai = rawChuaPhanLoai === '1' || rawChuaPhanLoai === 'true';

  if (q && q.length > MAX_SEARCH) {
    errors.push({ field: 'q', message: `Từ khoá tìm kiếm tối đa ${MAX_SEARCH} ký tự` });
  }
  if (khuMa && khuMa.length > MAX_CODE) {
    errors.push({ field: 'khuMa', message: 'Mã khu tối đa 10 ký tự' });
  }
  if (dmdvksMa && dmdvksMa.length > MAX_CODE) {
    errors.push({ field: 'dmdvksMa', message: 'Mã danh mục tối đa 10 ký tự' });
  }
  if (errors.length) fail(errors);

  return { ...parsePaging(query), q, khuMa, dmdvksMa, chuaPhanLoai };
}

/** `HH:MM` (DB là `time`); chuỗi rỗng ⇒ null. */
function readTime(errors, field, raw) {
  const text = str(raw);
  if (!text) return null;
  if (!TIME_RE.test(text)) {
    errors.push({ field, message: 'Giờ phải có dạng HH:MM' });
    return null;
  }
  return text.slice(0, 5);
}

/** Mảng mã khu: nhận mảng JSON hoặc một chuỗi; bỏ trùng, bỏ rỗng. */
function readKhuList(errors, raw) {
  const source = Array.isArray(raw) ? raw : str(raw) ? [raw] : [];
  const codes = [];
  source.forEach((item) => {
    const code = str(item);
    if (!code) return;
    if (code.length > MAX_CODE) {
      errors.push({ field: 'khuMa', message: 'Mã khu tối đa 10 ký tự' });
      return;
    }
    if (!codes.includes(code)) codes.push(code);
  });

  if (codes.length === 0) errors.push({ field: 'khuMa', message: 'Phải chọn ít nhất một khu' });
  if (codes.length > MAX_KHU) {
    errors.push({ field: 'khuMa', message: `Mỗi dịch vụ tối đa ${MAX_KHU} khu` });
  }
  return codes;
}

/**
 * Body thêm/sửa dịch vụ. 4 cột thống kê KHÔNG đọc từ client.
 *
 * `requireGioPhucVu` / `requireGia` chỉ bật khi **tạo** (UC-KS-DICHVUKS-01 §4):
 * dịch vụ công khai cho khách phải đủ giờ phục vụ và mốc giá đầu tiên.
 */
function validateDichVuKSBody(body = {}, { requireGioPhucVu = false, requireGia = false } = {}) {
  const errors = [];
  checkRequiredText(errors, 'dvks_ten', body.dvks_ten, 50);
  checkRequiredText(errors, 'dmdvks_ma', body.dmdvks_ma, MAX_CODE);
  checkRequiredText(errors, 'ndv_ma', body.ndv_ma, MAX_CODE);

  const ldvdlMa = optionalStr(body.ldvdl_ma);
  if (ldvdlMa && ldvdlMa.length > MAX_CODE) {
    errors.push({ field: 'ldvdl_ma', message: 'Mã loại dịch vụ tối đa 10 ký tự' });
  }

  if (requireGioPhucVu && !str(body.dvks_khunggiobatdauphucvu)) {
    errors.push({
      field: 'dvks_khunggiobatdauphucvu',
      message: 'Bắt buộc nhập giờ bắt đầu phục vụ',
    });
  }
  if (requireGioPhucVu && !str(body.dvks_khunggiothoiphucvu)) {
    errors.push({
      field: 'dvks_khunggiothoiphucvu',
      message: 'Bắt buộc nhập giờ kết thúc phục vụ',
    });
  }

  const batDau = readTime(errors, 'dvks_khunggiobatdauphucvu', body.dvks_khunggiobatdauphucvu);
  const ketThuc = readTime(errors, 'dvks_khunggiothoiphucvu', body.dvks_khunggiothoiphucvu);
  if (batDau && ketThuc && ketThuc <= batDau) {
    errors.push({
      field: 'dvks_khunggiothoiphucvu',
      message: 'Giờ kết thúc phải sau giờ bắt đầu',
    });
  }

  // Từ 15/12/2026: số lượt/ngày là **trần tồn** của dịch vụ (UC-KH-DATPHONG-02) nên bắt buộc
  // và phải >= 1 — bỏ nghĩa "0 = không giới hạn" của dữ liệu cũ. Kiểm tay để báo lỗi rõ nghĩa
  // (readInt chỉ trả "Phải nằm trong khoảng 1 - 9007199254740991").
  const rawSoLuot = body.dvks_soluotphucphutoidatrongngay;
  let soLuot;
  if (rawSoLuot === undefined || rawSoLuot === null || str(rawSoLuot) === '') {
    errors.push({
      field: 'dvks_soluotphucphutoidatrongngay',
      message: 'Bắt buộc nhập số lượt phục vụ tối đa mỗi ngày (ít nhất 1)',
    });
  } else {
    const so = Number(rawSoLuot);
    if (!Number.isFinite(so) || !Number.isInteger(so)) {
      errors.push({
        field: 'dvks_soluotphucphutoidatrongngay',
        message: 'Số lượt phục vụ tối đa mỗi ngày phải là số nguyên',
      });
    } else if (so < 1) {
      errors.push({
        field: 'dvks_soluotphucphutoidatrongngay',
        message: 'Số lượt phục vụ tối đa mỗi ngày phải từ 1 trở lên',
      });
    } else if (so > MAX_SO_LUOT) {
      errors.push({
        field: 'dvks_soluotphucphutoidatrongngay',
        message: `Số lượt phục vụ tối đa mỗi ngày không vượt quá ${MAX_SO_LUOT}`,
      });
    } else {
      soLuot = so;
    }
  }
  const khuMa = readKhuList(errors, body.khuMa);
  const gdvGia = readNumber(errors, 'gdv_gia', body.gdv_gia, { min: 0, max: MAX_MONEY });
  if (requireGia && gdvGia === undefined && !errors.some((item) => item.field === 'gdv_gia')) {
    errors.push({ field: 'gdv_gia', message: 'Bắt buộc nhập giá dịch vụ' });
  }

  if (errors.length) fail(errors);

  return {
    dvks_ten: str(body.dvks_ten),
    dvks_mota: optionalStr(body.dvks_mota),
    dvks_khunggiobatdauphucvu: batDau,
    dvks_khunggiothoiphucvu: ketThuc,
    dvks_soluotphucphutoidatrongngay: soLuot ?? 1,
    ndv_ma: str(body.ndv_ma),
    dmdvks_ma: str(body.dmdvks_ma),
    ldvdl_ma: ldvdlMa,
    khuMa,
    gdv_gia: gdvGia,
  };
}

/** Body tạo dịch vụ: bắt buộc đủ giờ phục vụ + giá (mốc giá đầu tiên). */
function validateDichVuKSCreateBody(body = {}) {
  return validateDichVuKSBody(body, { requireGioPhucVu: true, requireGia: true });
}

/**
 * Query `GET /api/dich-vu-ks/:id/ton?soNgay=7` — xem tồn theo ngày (UC-KH-DATPHONG-02).
 * `soNgay` 1..30, mặc định 7; cùng giới hạn với `validateChiTietPhongQuery`.
 */
function validateDichVuKSTonQuery(query = {}) {
  const errors = [];
  const soNgay = readInt(errors, 'soNgay', query.soNgay, { min: 1, max: MAX_SO_NGAY_TON });
  if (errors.length) fail(errors);
  return { soNgay: soNgay ?? SO_NGAY_TON_MAC_DINH };
}

module.exports = {
  validateDichVuKSId,
  validateDichVuKSListQuery,
  validateDichVuKSBody,
  validateDichVuKSCreateBody,
  validateDichVuKSTonQuery,
};
