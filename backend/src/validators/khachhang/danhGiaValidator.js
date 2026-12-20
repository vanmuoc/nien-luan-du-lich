// src/validators/khachhang/danhGiaValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { parsePaging } = require('../../shared/utils/paging');
const { chuanHoaLoaiTieuChi } = require('../../shared/utils/danhGia');
const { str, optionalStr } = require('../common');

/** Mã phòng / mã dịch vụ: 1..10 ký tự `[A-Za-z0-9_]` (khoá nghiệp vụ dạng chuỗi). */
const MA_MAU = /^[A-Za-z0-9_]{1,10}$/;
const SAO_MIN = 1;
const SAO_MAX = 5;
const MAX_NOI_DUNG = 1000; // ô nhận xét trên form
const MAX_MUC = 30; // số đối tượng mỗi lần gửi
const MAX_MO_TA = 200; // mô tả một ảnh đánh giá
const MAX_ANH_MOI_LAN = 5; // số ảnh tối đa một request (DG-12)
/** Bốn loại nhận xét công khai — giá trị của `danhGia.loai` trong danh sách hợp nhất. */
const LOAI_NHAN_XET = new Set(['phong', 'dichvu', 'vesinh', 'phucvu']);

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Mã đối tượng bắt buộc + đúng định dạng. */
function readMa(errors, field, raw, nhan) {
  const ma = str(raw);
  if (!ma) {
    errors.push({ field, message: `Bắt buộc chọn ${nhan}` });
    return '';
  }
  if (!MA_MAU.test(ma)) {
    errors.push({ field, message: `Mã ${nhan} không hợp lệ` });
    return '';
  }
  return ma;
}

/** Số sao: số nguyên 1..5 (CHECK `dgp_sao` / `dgdv_ks_sao` / `dgks_sao`). */
function readSao(errors, field, raw) {
  const so = Number(raw);
  if (raw === null || raw === undefined || raw === '' || !Number.isInteger(so)) {
    errors.push({ field, message: 'Bắt buộc chọn số sao (1–5)' });
    return null;
  }
  if (so < SAO_MIN || so > SAO_MAX) {
    errors.push({ field, message: `Số sao phải từ ${SAO_MIN} đến ${SAO_MAX}` });
    return null;
  }
  return so;
}

/** Nội dung nhận xét: không bắt buộc, tối đa `MAX_NOI_DUNG` ký tự. */
function readNoiDung(errors, field, raw) {
  const noiDung = optionalStr(raw);
  if (noiDung && noiDung.length > MAX_NOI_DUNG) {
    errors.push({ field, message: `Nhận xét tối đa ${MAX_NOI_DUNG} ký tự` });
    return null;
  }
  return noiDung;
}

/**
 * Body gửi nhận xét (UC-KH-DANHGIA-01): mỗi mục là một phòng hoặc một dịch vụ của đơn.
 * Chỉ nhận số sao + nội dung; mã đối tượng do client chọn từ danh sách BE trả về.
 */
function validateDanhGiaBody(body = {}) {
  const errors = [];
  const dsPhongRaw = Array.isArray(body.phong) ? body.phong : [];
  const dsDichVuRaw = Array.isArray(body.dichVu) ? body.dichVu : [];

  if (!dsPhongRaw.length && !dsDichVuRaw.length) {
    errors.push({ field: 'phong', message: 'Chọn ít nhất một mục để đánh giá' });
  }
  if (dsPhongRaw.length + dsDichVuRaw.length > MAX_MUC) {
    errors.push({ field: 'phong', message: `Mỗi lần gửi tối đa ${MAX_MUC} mục` });
  }

  const phong = [];
  const daCoPhong = new Set();
  dsPhongRaw.slice(0, MAX_MUC).forEach((raw, index) => {
    const item = raw && typeof raw === 'object' ? raw : {};
    const field = `phong[${index}]`;
    const ma = readMa(errors, `${field}.phong_ma`, item.phong_ma ?? item.phongMa, 'phòng');
    const sao = readSao(errors, `${field}.sao`, item.sao);
    const noiDung = readNoiDung(errors, `${field}.noi_dung`, item.noi_dung ?? item.noiDung);

    if (!ma || !sao) return;
    if (daCoPhong.has(ma)) {
      errors.push({ field, message: 'Trùng phòng trong cùng lần gửi' });
      return;
    }
    daCoPhong.add(ma);
    phong.push({ phong_ma: ma, sao, noi_dung: noiDung });
  });

  const dichVu = [];
  const daCoDichVu = new Set();
  dsDichVuRaw.slice(0, MAX_MUC).forEach((raw, index) => {
    const item = raw && typeof raw === 'object' ? raw : {};
    const field = `dichVu[${index}]`;
    const ma = readMa(errors, `${field}.dvks_ma`, item.dvks_ma ?? item.dvksMa, 'dịch vụ');
    const sao = readSao(errors, `${field}.sao`, item.sao);
    const noiDung = readNoiDung(errors, `${field}.noi_dung`, item.noi_dung ?? item.noiDung);

    if (!ma || !sao) return;
    if (daCoDichVu.has(ma)) {
      errors.push({ field, message: 'Trùng dịch vụ trong cùng lần gửi' });
      return;
    }
    daCoDichVu.add(ma);
    dichVu.push({ dvks_ma: ma, sao, noi_dung: noiDung });
  });

  if (errors.length) fail(errors);
  return { phong, dichVu };
}

/**
 * Body gửi **một** tiêu chí khách sạn (vệ sinh/phục vụ) — UC-KH-DANHGIA-02.
 * `loai` nhận `VESINH`/`PHUCVU` (chuẩn hoá chữ hoa, không phân biệt hoa/thường).
 */
function validateTieuChiBody(body = {}) {
  const errors = [];
  const loai = chuanHoaLoaiTieuChi(body.loai);
  if (!loai) {
    errors.push({ field: 'loai', message: 'Chỉ đánh giá được vệ sinh hoặc phục vụ' });
  }
  const sao = readSao(errors, 'sao', body.sao);
  const noiDung = readNoiDung(errors, 'noi_dung', body.noi_dung ?? body.noiDung);

  if (errors.length) fail(errors);
  return { loai, sao, noi_dung: noiDung };
}

/**
 * Param `:loai` của route ảnh tiêu chí: `vesinh`/`phucvu` (không phân biệt hoa/thường)
 * ⇒ `VESINH`/`PHUCVU` — dùng thẳng làm giá trị cột `danhgiakhachsan.dgks_loai`.
 */
function validateTieuChiParam(raw) {
  const loai = chuanHoaLoaiTieuChi(raw);
  if (!loai) fail([{ field: 'loai', message: 'Chỉ đánh giá được vệ sinh hoặc phục vụ' }]);
  return loai;
}

/** Param mã đối tượng trên URL ảnh (`:phongMa`, `:dvksMa`) — khoá nghiệp vụ dạng chuỗi. */
function validateMaTrenUrl(raw) {
  const ma = str(raw);
  if (!MA_MAU.test(ma)) fail([{ field: 'ma', message: 'Mã không hợp lệ' }]);
  return ma;
}

/**
 * Body multipart của endpoint ảnh: `mota` là JSON mảng mô tả theo thứ tự tệp (không bắt buộc).
 * Số tệp do multer chặn (tối đa 5); tổng ảnh của một nhận xét do service đếm trong transaction.
 */
function validateAnhDanhGiaBody(body = {}) {
  const errors = [];
  let dsMoTa = [];

  const raw = body.mota;
  if (raw !== undefined && raw !== null && raw !== '') {
    if (Array.isArray(raw)) {
      dsMoTa = raw;
    } else if (typeof raw === 'string') {
      try {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) {
          errors.push({ field: 'mota', message: 'Mô tả ảnh phải là mảng' });
        } else {
          dsMoTa = parsed;
        }
      } catch {
        errors.push({ field: 'mota', message: 'Mô tả ảnh không phải JSON hợp lệ' });
      }
    } else {
      errors.push({ field: 'mota', message: 'Mô tả ảnh phải là mảng' });
    }
  }

  if (dsMoTa.length > MAX_ANH_MOI_LAN) {
    errors.push({
      field: 'mota',
      message: `Mỗi lần thêm tối đa ${MAX_ANH_MOI_LAN} ảnh`,
    });
  }

  const mota = dsMoTa.map((item, index) => {
    const text = optionalStr(item);
    if (text && text.length > MAX_MO_TA) {
      errors.push({
        field: `mota[${index}]`,
        message: `Mô tả ảnh tối đa ${MAX_MO_TA} ký tự`,
      });
    }
    return text;
  });

  if (errors.length) fail(errors);
  return { mota };
}

/**
 * Danh sách nhận xét công khai (FE-PAG-04): phân trang phía server, lọc **tuỳ chọn** theo
 * một tiêu chí `loai` (`phong`/`dichvu`/`vesinh`/`phucvu`) — bấm vào thẻ tiêu chí ở trang
 * chi tiết phòng (UC-KH-PHONG-01). Bỏ trống hoặc `all` ⇒ cả 4 loại. Giá trị khác ⇒ `422`.
 */
function validateDanhGiaCongKhaiQuery(query = {}) {
  const paging = parsePaging(query);
  const raw = String(query.loai ?? '').trim().toLowerCase();
  if (!raw || raw === 'all' || raw === 'tatca') return { ...paging, loai: null };
  if (!LOAI_NHAN_XET.has(raw)) {
    fail([{ field: 'loai', message: 'Tiêu chí đánh giá không hợp lệ' }]);
  }
  return { ...paging, loai: raw };
}

module.exports = {
  validateDanhGiaBody,
  validateTieuChiBody,
  validateTieuChiParam,
  validateMaTrenUrl,
  validateAnhDanhGiaBody,
  validateDanhGiaCongKhaiQuery,
  MAX_NOI_DUNG,
  MAX_MUC,
  MAX_MO_TA,
  MAX_ANH_MOI_LAN,
};
