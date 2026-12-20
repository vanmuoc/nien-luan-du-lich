// src/validators/khachsan/tonPhongKSValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, readBoolean, readInt } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');
const { formatDateOnly } = require('../../shared/utils/dateOnly');
const { dsNgay } = require('../../shared/utils/lichGiaCongKhai');
const {
  SO_NGAY_TRA_CUU,
  SO_NGAY_DICH_VU_MAC_DINH,
  SO_NGAY_DICH_VU_TOI_DA,
} = require('../../shared/constants/traCuuPhong');

const MAX_CODE = 10;
const MAX_SEARCH = 50;
/** SĐT khách đặt: giữ đúng chữ số, 3–15 số (TON-31). */
const MIN_SDT_DIGITS = 3;
const MAX_SDT_DIGITS = 15;
const NGAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const MA_RE = /^[A-Za-z0-9_]{1,10}$/;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Cửa sổ tra cứu: hôm nay .. hôm nay + 59 (TON-14). */
function cuaSoNgay() {
  const ngayList = dsNgay(formatDateOnly(new Date()), SO_NGAY_TRA_CUU);
  return { homNay: ngayList[0], toiDa: ngayList[ngayList.length - 1] };
}

/**
 * Ngày trong cửa sổ tra cứu. Bỏ trống ⇒ `macDinh`; sai định dạng/ngoài khoảng ⇒ lỗi
 * `Ngày xem không hợp lệ` (E3).
 */
function readNgayTrongCuaSo(errors, field, raw, macDinh = null) {
  const text = str(raw);
  if (!text) return macDinh;

  const { homNay, toiDa } = cuaSoNgay();
  const hopLe =
    NGAY_RE.test(text) &&
    !Number.isNaN(Date.parse(text)) &&
    text >= homNay &&
    text <= toiDa;

  if (!hopLe) {
    errors.push({ field, message: 'Ngày xem không hợp lệ' });
    return undefined;
  }
  return text;
}

/** Mã nghiệp vụ dạng chuỗi (`varchar(10)`). */
function readMa(errors, field, raw, { batBuoc = false } = {}) {
  const text = str(raw);
  if (!text) {
    if (batBuoc) errors.push({ field, message: 'Bắt buộc nhập' });
    return null;
  }
  if (text.length > MAX_CODE || !MA_RE.test(text)) {
    errors.push({
      field,
      message: `Mã không hợp lệ (tối đa ${MAX_CODE} ký tự chữ, số, dấu _)`,
    });
    return null;
  }
  return text;
}

/**
 * SĐT khách đặt (`TON-31`): bỏ mọi ký tự không phải chữ số rồi so khớp **chứa** ở model,
 * nên gõ `0798 239 093`, `798239093` hay `9093` đều dùng được. Dán số quốc tế
 * `+84 798-239-093` thì bỏ tiền tố `84` để khớp số lưu trong DB (`0798239093`).
 * Không có chữ số nào ⇒ coi như không lọc (không chặn người dùng đang gõ dở).
 */
function readSdt(errors, field, raw) {
  let digits = str(raw).replace(/[^0-9]/g, '');
  if (!digits) return null;
  // Số Việt Nam không bắt đầu bằng `84`; chỉ bỏ khi phần còn lại vẫn đủ dài để so khớp.
  if (digits.length >= 11 && digits.startsWith('84')) digits = digits.slice(2);

  if (digits.length < MIN_SDT_DIGITS || digits.length > MAX_SDT_DIGITS) {
    errors.push({
      field,
      message: `Số điện thoại phải có ${MIN_SDT_DIGITS}–${MAX_SDT_DIGITS} chữ số`,
    });
    return null;
  }
  return digits;
}

/**
 * `GET /api/ton-phong-ks` — lưới phòng vật lý của một ngày (TON-14, TON-16).
 * @param {object} query query string thô
 */
function validateLuoiQuery(query = {}) {
  const errors = [];
  const paging = parsePaging(query);

  const ngay = readNgayTrongCuaSo(errors, 'ngay', query.ngay, formatDateOnly(new Date()));
  const khuMa = readMa(errors, 'khu_ma', query.khu_ma);
  const tangStt = readMa(errors, 'tang_stt', query.tang_stt);
  const dmpMa = readMa(errors, 'dmp_ma', query.dmp_ma);

  const q = str(query.q);
  if (q.length > MAX_SEARCH) {
    errors.push({ field: 'q', message: `Không được vượt quá ${MAX_SEARCH} ký tự` });
  }

  const sdt = readSdt(errors, 'sdt', query.sdt);

  const chiConTrong = readBoolean(errors, 'chi_con_trong', query.chi_con_trong) === true;
  const chiDaDuyet = readBoolean(errors, 'chi_da_duyet', query.chi_da_duyet) === true;

  if (errors.length) fail(errors);

  return {
    ...paging,
    ngay,
    khu_ma: khuMa,
    tang_stt: tangStt,
    dmp_ma: dmpMa,
    q,
    sdt,
    chi_con_trong: chiConTrong,
    chi_da_duyet: chiDaDuyet,
  };
}

/** `GET /api/ton-phong-ks/chi-tiet` — chi tiết một ô (§4.2). */
function validateChiTietQuery(query = {}) {
  const errors = [];

  const phongMa = readMa(errors, 'phong_ma', query.phong_ma, { batBuoc: true });
  const kgMa = readMa(errors, 'kg_ma', query.kg_ma, { batBuoc: true });
  const ngay = readNgayTrongCuaSo(errors, 'ngay', query.ngay);

  if (!str(query.ngay)) {
    errors.push({ field: 'ngay', message: 'Bắt buộc nhập' });
  }

  if (errors.length) fail(errors);

  return { phong_ma: phongMa, kg_ma: kgMa, ngay };
}

/**
 * `POST /api/ton-phong-ks/vo-hieu` và `/mo-lai` — cần đúng một mã phòng (đại diện hoặc
 * phòng vật lý) và **tuỳ chọn** một khung giờ (`VH-01`, `VH-09`):
 * - có `kg_ma` ⇒ chỉ đổi trạng thái đúng khung giờ đó;
 * - thiếu `kg_ma` ⇒ đổi **cả phòng** (mọi khung giờ của khách sạn).
 *
 * Kiểm quyền sở hữu, khung giờ thuộc khách sạn và trạng thái nằm ở service/`PhongVohieuModel`.
 */
function validatePhongVohieuBody(body = {}) {
  const errors = [];
  const phongMa = readMa(errors, 'phong_ma', body.phong_ma, { batBuoc: true });
  const kgMa = readMa(errors, 'kg_ma', body.kg_ma);

  if (errors.length) fail(errors);

  return { phong_ma: phongMa, kg_ma: kgMa };
}

/** `GET /api/ton-dich-vu-ks` — dịch vụ × N ngày (§4.3, TON-17). */
function validateDichVuQuery(query = {}) {
  const errors = [];

  const tuNgay = readNgayTrongCuaSo(errors, 'tu_ngay', query.tu_ngay, formatDateOnly(new Date()));
  const soNgay =
    readInt(errors, 'so_ngay', query.so_ngay, { min: 1, max: SO_NGAY_DICH_VU_TOI_DA }) ??
    SO_NGAY_DICH_VU_MAC_DINH;
  const khuMa = readMa(errors, 'khu_ma', query.khu_ma);

  if (errors.length) fail(errors);

  return { tu_ngay: tuNgay, so_ngay: soNgay, khu_ma: khuMa };
}

module.exports = {
  validateLuoiQuery,
  validateChiTietQuery,
  validateDichVuQuery,
  validatePhongVohieuBody,
};
