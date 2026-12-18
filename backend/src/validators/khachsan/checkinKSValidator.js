// src/validators/khachsan/checkinKSValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { str, optionalStr, readInt, readBoolean } = require('../common');
const { parsePaging } = require('../../shared/utils/paging');
const {
  formatDateOnly,
  previousDateOnly,
  nextDateOnly,
} = require('../../shared/utils/dateOnly');
const {
  CI_SO_NGAY_TRUOC,
  CI_SO_NGAY_SAU,
  CI_SO_SUAT_TOI_DA,
  CI_SO_KHACH_TOI_DA,
  CI_HOTEN_TOI_DA,
  CI_GIAYTO_TOI_DA,
  CI_QUOCTICH_TOI_DA,
  CI_DIACHI_TOI_DA,
  CI_QUOCTICH_MAC_DINH,
  LOAI_GIAY_TO,
  GIOI_TINH,
  CI_GHI_CHU_TOI_DA,
  TRANG_THAI_SUAT,
} = require('../../shared/constants/checkin');

const MAX_CODE = 10;
const MAX_SEARCH = 50;
const NGAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const MA_RE = /^[A-Za-z0-9_]{1,10}$/;
const CCCD_RE = /^\d{12}$/;
const HOCHIEU_RE = /^[A-Za-z0-9]{6,12}$/;
const GIAY_TO_KHAC_MIN = 3;
const TRANG_THAI_HOP_LE = new Set(Object.values(TRANG_THAI_SUAT));
const GIAY_TO_HOP_LE = new Set(Object.values(LOAI_GIAY_TO));
const GIOI_TINH_HOP_LE = new Set(Object.values(GIOI_TINH));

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
 * Ngày xem của màn lễ tân: hôm qua .. hôm nay + 30 (`CI_SO_NGAY_TRUOC/SAU`).
 * Bỏ trống ⇒ `null` (service lấy hôm nay). Sai định dạng/ngoài khoảng ⇒ `422`.
 */
function readNgay(errors, raw) {
  const text = str(raw);
  if (!text) return null;

  const homNay = formatDateOnly(new Date());
  const tu = congNgay(homNay, -CI_SO_NGAY_TRUOC);
  const den = congNgay(homNay, CI_SO_NGAY_SAU);
  const hopLe =
    NGAY_RE.test(text) && !Number.isNaN(Date.parse(text)) && text >= tu && text <= den;

  if (!hopLe) {
    errors.push({ field: 'ngay', message: 'Ngày xem không hợp lệ' });
    return undefined;
  }
  return text;
}

/** Mã nghiệp vụ dạng chuỗi (`varchar(10)`); rỗng ⇒ `null` (không lọc). */
function readMa(errors, field, raw) {
  const text = str(raw);
  if (!text) return null;
  if (text.length > MAX_CODE || !MA_RE.test(text)) {
    errors.push({ field, message: 'Mã không hợp lệ' });
    return null;
  }
  return text;
}

/**
 * Một khách lưu trú của suất (CI-21, CI-22). Đẩy lỗi vào `errors`; trả `null` nếu khách này
 * còn lỗi để không lưu vào danh sách đã chuẩn hoá.
 */
function docMotKhach(errors, field, raw) {
  const item = raw && typeof raw === 'object' ? raw : {};
  const truoc = errors.length;

  const hoTen = str(item.hoTen ?? item.ho_ten);
  if (!hoTen) {
    errors.push({ field: `${field}.hoTen`, message: 'Bắt buộc nhập họ tên khách' });
  } else if (hoTen.length > CI_HOTEN_TOI_DA) {
    errors.push({
      field: `${field}.hoTen`,
      message: `Họ tên tối đa ${CI_HOTEN_TOI_DA} ký tự`,
    });
  }

  const loaiGiayTo =
    str(item.loaiGiayTo ?? item.loai_giay_to).toUpperCase() || LOAI_GIAY_TO.CCCD;
  if (!GIAY_TO_HOP_LE.has(loaiGiayTo)) {
    errors.push({ field: `${field}.loaiGiayTo`, message: 'Loại giấy tờ không hợp lệ' });
  }

  const soGiayTo = str(item.soGiayTo ?? item.so_giay_to);
  if (!soGiayTo) {
    errors.push({ field: `${field}.soGiayTo`, message: 'Bắt buộc nhập số giấy tờ' });
  } else if (soGiayTo.length > CI_GIAYTO_TOI_DA) {
    errors.push({
      field: `${field}.soGiayTo`,
      message: `Số giấy tờ tối đa ${CI_GIAYTO_TOI_DA} ký tự`,
    });
  } else if (loaiGiayTo === LOAI_GIAY_TO.CCCD && !CCCD_RE.test(soGiayTo)) {
    errors.push({ field: `${field}.soGiayTo`, message: 'CCCD phải gồm đúng 12 chữ số' });
  } else if (loaiGiayTo === LOAI_GIAY_TO.HOCHIEU && !HOCHIEU_RE.test(soGiayTo)) {
    errors.push({
      field: `${field}.soGiayTo`,
      message: 'Hộ chiếu gồm 6-12 chữ cái hoặc chữ số',
    });
  } else if (
    loaiGiayTo === LOAI_GIAY_TO.KHAC &&
    soGiayTo.length < GIAY_TO_KHAC_MIN
  ) {
    errors.push({
      field: `${field}.soGiayTo`,
      message: `Giấy tờ khác phải có ít nhất ${GIAY_TO_KHAC_MIN} ký tự`,
    });
  }

  const ngaySinh = str(item.ngaySinh ?? item.ngay_sinh);
  if (!ngaySinh) {
    errors.push({ field: `${field}.ngaySinh`, message: 'Bắt buộc nhập ngày sinh' });
  } else if (!NGAY_RE.test(ngaySinh) || Number.isNaN(Date.parse(ngaySinh))) {
    errors.push({
      field: `${field}.ngaySinh`,
      message: 'Ngày sinh không hợp lệ (YYYY-MM-DD)',
    });
  } else if (ngaySinh > formatDateOnly(new Date())) {
    errors.push({ field: `${field}.ngaySinh`, message: 'Ngày sinh không được ở tương lai' });
  }

  const gioiTinh = str(item.gioiTinh ?? item.gioi_tinh).toUpperCase();
  if (!GIOI_TINH_HOP_LE.has(gioiTinh)) {
    errors.push({ field: `${field}.gioiTinh`, message: 'Giới tính không hợp lệ' });
  }

  const quocTich = str(item.quocTich ?? item.quoc_tich) || CI_QUOCTICH_MAC_DINH;
  if (quocTich.length > CI_QUOCTICH_TOI_DA) {
    errors.push({
      field: `${field}.quocTich`,
      message: `Quốc tịch tối đa ${CI_QUOCTICH_TOI_DA} ký tự`,
    });
  }

  const queQuan = str(item.queQuan ?? item.que_quan);
  if (!queQuan) {
    errors.push({ field: `${field}.queQuan`, message: 'Bắt buộc nhập quê quán' });
  } else if (queQuan.length > CI_DIACHI_TOI_DA) {
    errors.push({
      field: `${field}.queQuan`,
      message: `Quê quán tối đa ${CI_DIACHI_TOI_DA} ký tự`,
    });
  }

  const thuongTru = str(item.thuongTru ?? item.thuong_tru);
  if (!thuongTru) {
    errors.push({ field: `${field}.thuongTru`, message: 'Bắt buộc nhập thường trú' });
  } else if (thuongTru.length > CI_DIACHI_TOI_DA) {
    errors.push({
      field: `${field}.thuongTru`,
      message: `Thường trú tối đa ${CI_DIACHI_TOI_DA} ký tự`,
    });
  }

  if (errors.length > truoc) return null;

  return {
    hoTen,
    loaiGiayTo,
    soGiayTo,
    ngaySinh,
    gioiTinh,
    quocTich,
    queQuan,
    thuongTru,
  };
}

/**
 * Danh sách khách của **một suất**: 1..20 khách, không trùng số giấy tờ trong cùng suất
 * (khớp UNIQUE `(hdks_ma, pdd_donvi, ckk_sogiayto)` - CI-22).
 */
function docDsKhach(errors, field, raw) {
  const dsRaw = Array.isArray(raw) ? raw : [];
  if (!dsRaw.length) {
    errors.push({ field, message: 'Khai ít nhất một khách cho suất phòng' });
    return [];
  }
  if (dsRaw.length > CI_SO_KHACH_TOI_DA) {
    errors.push({
      field,
      message: `Mỗi suất khai tối đa ${CI_SO_KHACH_TOI_DA} khách`,
    });
  }

  const ds = [];
  const daCo = new Set();

  dsRaw.slice(0, CI_SO_KHACH_TOI_DA).forEach((rawKhach, index) => {
    const khach = docMotKhach(errors, `${field}[${index}]`, rawKhach);
    if (!khach) return;

    if (daCo.has(khach.soGiayTo)) {
      errors.push({
        field: `${field}[${index}].soGiayTo`,
        message: 'Số giấy tờ bị trùng trong cùng suất',
      });
      return;
    }
    daCo.add(khach.soGiayTo);
    ds.push(khach);
  });

  return ds;
}

/**
 * `GET /api/le-tan` — danh sách suất phòng của một ngày
 * (UC-KS-CHECKIN-01 §4.1, UC-KS-TRAPHONG-01).
 * `tre_gio = 1` chỉ lấy suất còn đang ở mà đã quá giờ trả (CI-18).
 * @param {object} query query string thô
 */
function validateLeTanQuery(query = {}) {
  const errors = [];
  const paging = parsePaging(query);

  const ngay = readNgay(errors, query.ngay);
  const kgMa = readMa(errors, 'kg_ma', query.kg_ma);

  const trangThai = str(query.trang_thai);
  if (trangThai && !TRANG_THAI_HOP_LE.has(trangThai)) {
    errors.push({ field: 'trang_thai', message: 'Trạng thái không hợp lệ' });
  }

  const q = str(query.q);
  if (q.length > MAX_SEARCH) {
    errors.push({ field: 'q', message: `Không được vượt quá ${MAX_SEARCH} ký tự` });
  }

  const treGio = readBoolean(errors, 'tre_gio', query.tre_gio);

  if (errors.length) fail(errors);

  return {
    ...paging,
    ngay,
    kg_ma: kgMa,
    trang_thai: trangThai || null,
    tre_gio: treGio === true,
    q,
  };
}

/**
 * `POST /api/dat-phong-ks/:hdksMa/checkin` — nhận phòng một hay nhiều suất (§4.2, CI-11).
 * Mỗi suất khai **đủ khách lưu trú**; `soKhach` suy ra = số khách đã khai (CI-21).
 * Chỉ kiểm hình dạng dữ liệu; suất có thuộc đơn / đã nhận chưa do service kiểm.
 */
function validateCheckinBody(body = {}) {
  const errors = [];

  const dsRaw = Array.isArray(body.suat) ? body.suat : [];
  if (!dsRaw.length) {
    errors.push({ field: 'suat', message: 'Chọn ít nhất một suất phòng' });
  } else if (dsRaw.length > CI_SO_SUAT_TOI_DA) {
    errors.push({ field: 'suat', message: `Tối đa ${CI_SO_SUAT_TOI_DA} suất mỗi lượt` });
  }

  const suat = [];
  const daCo = new Set();

  dsRaw.slice(0, CI_SO_SUAT_TOI_DA).forEach((raw, index) => {
    const item = raw && typeof raw === 'object' ? raw : {};
    const field = `suat[${index}]`;

    const donViRaw = item.donVi ?? item.don_vi;
    if (donViRaw === undefined || donViRaw === null || donViRaw === '') {
      errors.push({ field: `${field}.donVi`, message: 'Bắt buộc chọn suất phòng' });
      return;
    }

    const donVi = readInt(errors, `${field}.donVi`, donViRaw, {
      min: 1,
      max: Number.MAX_SAFE_INTEGER,
    });

    const khach = docDsKhach(errors, `${field}.khach`, item.khach ?? item.khachLuuTru);

    if (donVi === undefined) return;

    if (daCo.has(donVi)) {
      errors.push({ field, message: 'Suất phòng bị lặp trong cùng lượt' });
      return;
    }
    daCo.add(donVi);
    suat.push({ donVi, khach, soKhach: khach.length });
  });

  const ghiChu = optionalStr(body.ghiChu ?? body.ghi_chu);
  if (ghiChu && ghiChu.length > CI_GHI_CHU_TOI_DA) {
    errors.push({ field: 'ghiChu', message: `Ghi chú tối đa ${CI_GHI_CHU_TOI_DA} ký tự` });
  }

  if (errors.length) fail(errors);

  return { suat, ghiChu: ghiChu || null };
}

/** `:donVi` trên URL — số nguyên ≥ 1. */
function validateDonViParam(raw) {
  const so = Number(raw);
  if (!Number.isInteger(so) || so < 1) {
    fail([{ field: 'donVi', message: 'Suất phòng không hợp lệ' }]);
  }
  return so;
}

/**
 * `PUT /api/dat-phong-ks/:hdksMa/checkin/:donVi/khach` — thay **toàn bộ** danh sách khách
 * của một suất đang ở (CI-24). Cùng ràng buộc trường như lúc nhận phòng (CI-21, CI-22).
 */
function validateKhachBody(body = {}) {
  const errors = [];
  const khach = docDsKhach(errors, 'khach', body.khach ?? body.khachLuuTru);
  if (errors.length) fail(errors);
  return { khach };
}

/**
 * `POST /api/dat-phong-ks/:hdksMa/checkout` — trả phòng một hay nhiều suất
 * (UC-KS-TRAPHONG-01 §4.2, CI-16). Chỉ cần `donVi`; khách đã ghi lúc nhận phòng.
 */
function validateCheckoutBody(body = {}) {
  const errors = [];

  const dsRaw = Array.isArray(body.suat) ? body.suat : [];
  if (!dsRaw.length) {
    errors.push({ field: 'suat', message: 'Chọn ít nhất một suất phòng' });
  } else if (dsRaw.length > CI_SO_SUAT_TOI_DA) {
    errors.push({ field: 'suat', message: `Tối đa ${CI_SO_SUAT_TOI_DA} suất mỗi lượt` });
  }

  const suat = [];
  const daCo = new Set();

  dsRaw.slice(0, CI_SO_SUAT_TOI_DA).forEach((raw, index) => {
    const item = raw && typeof raw === 'object' ? raw : {};
    const field = `suat[${index}]`;

    const donViRaw = item.donVi ?? item.don_vi;
    if (donViRaw === undefined || donViRaw === null || donViRaw === '') {
      errors.push({ field: `${field}.donVi`, message: 'Bắt buộc chọn suất phòng' });
      return;
    }

    const donVi = readInt(errors, `${field}.donVi`, donViRaw, {
      min: 1,
      max: Number.MAX_SAFE_INTEGER,
    });
    if (donVi === undefined) return;

    if (daCo.has(donVi)) {
      errors.push({ field, message: 'Suất phòng bị lặp trong cùng lượt' });
      return;
    }
    daCo.add(donVi);
    suat.push({ donVi });
  });

  const ghiChu = optionalStr(body.ghiChu ?? body.ghi_chu);
  if (ghiChu && ghiChu.length > CI_GHI_CHU_TOI_DA) {
    errors.push({ field: 'ghiChu', message: `Ghi chú tối đa ${CI_GHI_CHU_TOI_DA} ký tự` });
  }

  if (errors.length) fail(errors);

  return { suat, ghiChu: ghiChu || null };
}

module.exports = {
  validateLeTanQuery,
  validateCheckinBody,
  validateKhachBody,
  validateCheckoutBody,
  validateDonViParam,
  TRANG_THAI_HOP_LE,
};
