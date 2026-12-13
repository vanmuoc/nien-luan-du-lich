// src/validators/khachsan/dichVuKSValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, checkRequiredText, readInt } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');

const MAX_SEARCH = 50;
const MAX_CODE = 10;
const MAX_KHU = 50;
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

/** Body thêm/sửa dịch vụ. 4 cột thống kê KHÔNG đọc từ client. */
function validateDichVuKSBody(body = {}) {
  const errors = [];
  checkRequiredText(errors, 'dvks_ten', body.dvks_ten, 50);
  checkRequiredText(errors, 'dmdvks_ma', body.dmdvks_ma, MAX_CODE);
  checkRequiredText(errors, 'ndv_ma', body.ndv_ma, MAX_CODE);

  const ldvdlMa = optionalStr(body.ldvdl_ma);
  if (ldvdlMa && ldvdlMa.length > MAX_CODE) {
    errors.push({ field: 'ldvdl_ma', message: 'Mã loại dịch vụ tối đa 10 ký tự' });
  }

  const batDau = readTime(errors, 'dvks_khunggiobatdauphucvu', body.dvks_khunggiobatdauphucvu);
  const ketThuc = readTime(errors, 'dvks_khunggiothoiphucvu', body.dvks_khunggiothoiphucvu);
  if (batDau && ketThuc && ketThuc <= batDau) {
    errors.push({
      field: 'dvks_khunggiothoiphucvu',
      message: 'Giờ kết thúc phải sau giờ bắt đầu',
    });
  }

  const soLuot = readInt(
    errors,
    'dvks_soluotphucphutoidatrongngay',
    body.dvks_soluotphucphutoidatrongngay,
    { min: 0 }
  );
  const khuMa = readKhuList(errors, body.khuMa);

  if (errors.length) fail(errors);

  return {
    dvks_ten: str(body.dvks_ten),
    dvks_mota: optionalStr(body.dvks_mota),
    dvks_khunggiobatdauphucvu: batDau,
    dvks_khunggiothoiphucvu: ketThuc,
    dvks_soluotphucphutoidatrongngay: soLuot ?? 0,
    ndv_ma: str(body.ndv_ma),
    dmdvks_ma: str(body.dmdvks_ma),
    ldvdl_ma: ldvdlMa,
    khuMa,
  };
}

module.exports = {
  validateDichVuKSId,
  validateDichVuKSListQuery,
  validateDichVuKSBody,
};
