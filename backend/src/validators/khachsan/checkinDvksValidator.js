// src/validators/khachsan/checkinDvksValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, readInt } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');
const { formatDateOnly, previousDateOnly, nextDateOnly } = require('../../shared/utils/dateOnly');
const { validateDonViParam } = require('./checkinKSValidator');
const {
  DVCI_SO_DONG_TOI_DA,
  DVCI_SO_LUOT_TOI_DA,
  DVCI_GHI_CHU_TOI_DA,
  DVCI_SO_NGAY_TRUOC,
  DVCI_SO_NGAY_SAU,
  TRANG_THAI_DICH_VU,
} = require('../../shared/constants/checkinDvks');

const MAX_CODE = 10;
const MAX_SEARCH = 50;
const NGAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const MA_RE = /^[A-Za-z0-9_]{1,10}$/;
const TRANG_THAI_HOP_LE = new Set(Object.values(TRANG_THAI_DICH_VU));

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Cộng/trừ `soNgay` ngày lịch, không qua UTC. */
function congNgay(ngay, soNgay) {
  if (soNgay === 0) return ngay;
  const buoc = soNgay > 0 ? nextDateOnly : previousDateOnly;
  let ketQua = ngay;
  for (let i = 0; i < Math.abs(soNgay); i += 1) ketQua = buoc(ketQua);
  return ketQua;
}

/**
 * Ngày xem của màn dịch vụ: hôm qua .. hôm nay + 30 (`DVCI_SO_NGAY_TRUOC/SAU`).
 * Bỏ trống ⇒ `null` (service lấy hôm nay). Sai định dạng/ngoài khoảng ⇒ `422`.
 */
function readNgay(errors, raw) {
  const text = str(raw);
  if (!text) return null;

  const homNay = formatDateOnly(new Date());
  const tu = congNgay(homNay, -DVCI_SO_NGAY_TRUOC);
  const den = congNgay(homNay, DVCI_SO_NGAY_SAU);
  const hopLe =
    NGAY_RE.test(text) && !Number.isNaN(Date.parse(text)) && text >= tu && text <= den;

  if (!hopLe) {
    errors.push({ field: 'ngay', message: 'Ngày xem không hợp lệ' });
    return undefined;
  }
  return text;
}

/** `GET /api/le-tan/dich-vu` — ngày + trạng thái + tìm kiếm + phân trang. */
function validateDichVuQuery(query = {}) {
  const errors = [];
  const ngay = readNgay(errors, query.ngay);

  const trangThai = str(query.trang_thai).toUpperCase();
  if (trangThai && !TRANG_THAI_HOP_LE.has(trangThai)) {
    errors.push({ field: 'trang_thai', message: 'Trạng thái dịch vụ không hợp lệ' });
  }

  const q = str(query.q);
  if (q.length > MAX_SEARCH) {
    errors.push({ field: 'q', message: `Từ khoá tối đa ${MAX_SEARCH} ký tự` });
  }

  if (errors.length) fail(errors);

  return {
    ...parsePaging(query),
    ngay,
    trang_thai: trangThai || null,
    q: q || null,
  };
}

/**
 * `POST /api/dat-phong-ks/:hdksMa/dich-vu/checkin` — nhận nhiều dòng dịch vụ của **một**
 * đơn trong một transaction (`DVCI-07`). Mỗi dòng: `dvksMa`, `ngay`, `soLuong` (1..trần).
 */
function validateCheckinBody(body = {}) {
  const errors = [];

  const dsRaw = Array.isArray(body.dong) ? body.dong : [];
  if (!dsRaw.length) {
    errors.push({ field: 'dong', message: 'Chọn ít nhất một dòng dịch vụ' });
  } else if (dsRaw.length > DVCI_SO_DONG_TOI_DA) {
    errors.push({
      field: 'dong',
      message: `Tối đa ${DVCI_SO_DONG_TOI_DA} dòng dịch vụ mỗi lượt`,
    });
  }

  const dong = [];
  const daCo = new Set();

  dsRaw.slice(0, DVCI_SO_DONG_TOI_DA).forEach((raw, index) => {
    const item = raw && typeof raw === 'object' ? raw : {};
    const field = `dong[${index}]`;
    const truoc = errors.length;

    const dvksMa = str(item.dvksMa ?? item.dvks_ma);
    if (!dvksMa) {
      errors.push({ field: `${field}.dvksMa`, message: 'Bắt buộc chọn dịch vụ' });
    } else if (dvksMa.length > MAX_CODE || !MA_RE.test(dvksMa)) {
      errors.push({ field: `${field}.dvksMa`, message: 'Mã dịch vụ không hợp lệ' });
    }

    const ngay = str(item.ngay);
    if (!NGAY_RE.test(ngay) || Number.isNaN(Date.parse(ngay))) {
      errors.push({ field: `${field}.ngay`, message: 'Ngày dùng dịch vụ không hợp lệ' });
    }

    const soLuongRaw = item.soLuong ?? item.so_luong;
    if (soLuongRaw === undefined || soLuongRaw === null || soLuongRaw === '') {
      errors.push({ field: `${field}.soLuong`, message: 'Bắt buộc nhập số lượt' });
      return;
    }
    const soLuong = readInt(errors, `${field}.soLuong`, soLuongRaw, {
      min: 1,
      max: DVCI_SO_LUOT_TOI_DA,
    });

    if (errors.length > truoc) return;

    const khoa = `${dvksMa}|${ngay}`;
    if (daCo.has(khoa)) {
      errors.push({ field, message: 'Dòng dịch vụ bị lặp trong cùng lượt' });
      return;
    }
    daCo.add(khoa);
    dong.push({ dvksMa, ngay, soLuong });
  });

  const ghiChu = optionalStr(body.ghiChu ?? body.ghi_chu);
  if (ghiChu && ghiChu.length > DVCI_GHI_CHU_TOI_DA) {
    errors.push({
      field: 'ghiChu',
      message: `Ghi chú tối đa ${DVCI_GHI_CHU_TOI_DA} ký tự`,
    });
  }

  if (errors.length) fail(errors);

  return { dong, ghiChu: ghiChu || null };
}

/** `:dvksMa` trên URL — mã nghiệp vụ dạng chuỗi. */
function validateDvksMaParam(raw) {
  const text = str(raw);
  if (!text || text.length > MAX_CODE || !MA_RE.test(text)) {
    fail([{ field: 'dvksMa', message: 'Mã dịch vụ không hợp lệ' }]);
  }
  return text;
}

/** `:ngay` trên URL — `YYYY-MM-DD` hợp lệ. */
function validateNgayParam(raw) {
  const text = str(raw);
  if (!NGAY_RE.test(text) || Number.isNaN(Date.parse(text))) {
    fail([{ field: 'ngay', message: 'Ngày dùng dịch vụ không hợp lệ' }]);
  }
  return text;
}

module.exports = {
  validateDichVuQuery,
  validateCheckinBody,
  validateDvksMaParam,
  validateNgayParam,
  validateDonViParam,
  TRANG_THAI_HOP_LE,
};
