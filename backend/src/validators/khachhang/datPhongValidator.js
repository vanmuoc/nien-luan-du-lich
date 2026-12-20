// src/validators/khachhang/datPhongValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { formatDateOnly, nextDateOnly } = require('../../shared/utils/dateOnly');
const { parsePaging } = require('../../shared/utils/paging');
const {
  str,
  optionalStr,
  checkEmail,
  checkPhone,
  readDate,
  readInt,
} = require('../common');

/** Khách chỉ đặt trong 60 ngày tới — khớp cửa sổ lịch giá lớn nhất của trang phòng. */
const SO_NGAY_TOI_DA = 60;
const MAX_DONG_PHONG = 30;
const MAX_DONG_DICH_VU = 100;
/**
 * Trần **kỹ thuật** cho số phòng một dòng, không phải trần bán: trần bán thật là
 * `min(gia_phong.so_luong, số phòng vật lý)` do service kẹp (`tranBanThucTe`). Con số này
 * chỉ để chặn input rác (chốt 17/12/2026, bỏ trần bán 10 cũ).
 */
const MAX_SO_LUONG_PHONG = 1000;
const MAX_SO_LUONG_DICH_VU = 99;
const MIN_TEN_KHACH = 2;
const MAX_TEN_KHACH = 50; // hoadonkhachsan.hdks_tenkhach varchar(50)
const MAX_EMAIL = 100; // hoadonkhachsan.hdks_email varchar(100)
const MAX_GHI_CHU = 500; // ô ghi chú trên form
const MAX_TIM_KIEM = 50;
const EMAIL_MAU = /^[A-Za-z0-9_]{1,10}$/; // mã phòng / khung giờ / dịch vụ

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Ngày `YYYY-MM-DD` cộng thêm `soNgay` ngày lịch (không qua UTC). */
function congNgay(ngay, soNgay) {
  let ketQua = ngay;
  for (let i = 0; i < soNgay; i += 1) ketQua = nextDateOnly(ketQua);
  return ketQua;
}

/** Mã nghiệp vụ dạng chuỗi 1..10 ký tự `[A-Za-z0-9_]`. */
function readMa(errors, field, raw, nhan) {
  const ma = str(raw);
  if (!ma) {
    errors.push({ field, message: `Bắt buộc chọn ${nhan}` });
    return '';
  }
  if (!EMAIL_MAU.test(ma)) {
    errors.push({ field, message: `Mã ${nhan} không hợp lệ` });
    return '';
  }
  return ma;
}

/**
 * Ngày đặt: bắt buộc, từ hôm nay tới `SO_NGAY_TOI_DA` ngày.
 * @returns {string|undefined} `undefined` khi đã có lỗi
 */
function readNgayDat(errors, field, raw, homNay, toiDa) {
  const ngay = readDate(errors, field, raw);
  if (ngay === undefined) return undefined;
  if (ngay === null) {
    errors.push({ field, message: 'Bắt buộc chọn ngày' });
    return undefined;
  }
  if (ngay < homNay) {
    errors.push({ field, message: 'Ngày không được trước hôm nay' });
    return undefined;
  }
  if (ngay > toiDa) {
    errors.push({ field, message: `Chỉ đặt được trong ${SO_NGAY_TOI_DA} ngày tới` });
    return undefined;
  }
  return ngay;
}

/**
 * Body đặt phòng + dịch vụ (UC-KH-DATPHONG-03).
 *
 * Không nhận giá từ client: đơn giá lấy từ CSDL rồi đi qua `giaKhachTra`.
 * Chặn trùng cặp (ngày, khung giờ) và (dịch vụ, ngày) vì khoá chính của hai bảng chi tiết
 * không cho hai dòng cùng khoá.
 */
function validateTaoDon(body = {}) {
  const errors = [];
  const homNay = formatDateOnly();
  const toiDa = congNgay(homNay, SO_NGAY_TOI_DA);

  const phongMa = readMa(errors, 'phong_ma', body.phong_ma ?? body.phongMa, 'phòng');

  const dsPhongRaw = Array.isArray(body.phong) ? body.phong : [];
  if (!dsPhongRaw.length) {
    errors.push({ field: 'phong', message: 'Chọn ít nhất một khung giờ' });
  } else if (dsPhongRaw.length > MAX_DONG_PHONG) {
    errors.push({ field: 'phong', message: `Tối đa ${MAX_DONG_PHONG} khung giờ mỗi đơn` });
  }

  const phong = [];
  const daCoPhong = new Set();
  dsPhongRaw.slice(0, MAX_DONG_PHONG).forEach((raw, index) => {
    const item = raw && typeof raw === 'object' ? raw : {};
    const field = `phong[${index}]`;

    const ngay = readNgayDat(errors, `${field}.ngay`, item.ngay, homNay, toiDa);
    const kgMa = readMa(errors, `${field}.kg_ma`, item.kg_ma ?? item.kgMa, 'khung giờ');
    const soLuong =
      readInt(errors, `${field}.soLuong`, item.soLuong, { min: 1, max: MAX_SO_LUONG_PHONG }) ?? 1;

    if (!ngay || !kgMa) return;

    const khoa = `${ngay}|${kgMa}`;
    if (daCoPhong.has(khoa)) {
      errors.push({ field, message: 'Trùng ngày và khung giờ' });
      return;
    }
    daCoPhong.add(khoa);
    phong.push({ ngay, kg_ma: kgMa, soLuong });
  });

  const dsDichVuRaw = Array.isArray(body.dichVu) ? body.dichVu : [];
  if (dsDichVuRaw.length > MAX_DONG_DICH_VU) {
    errors.push({ field: 'dichVu', message: `Tối đa ${MAX_DONG_DICH_VU} dòng dịch vụ` });
  }

  const dichVu = [];
  const daCoDichVu = new Set();
  dsDichVuRaw.slice(0, MAX_DONG_DICH_VU).forEach((raw, index) => {
    const item = raw && typeof raw === 'object' ? raw : {};
    const field = `dichVu[${index}]`;

    const dvksMa = readMa(errors, `${field}.dvks_ma`, item.dvks_ma ?? item.dvksMa, 'dịch vụ');
    const ngay = readNgayDat(errors, `${field}.ngay`, item.ngay, homNay, toiDa);
    const soLuong = readInt(errors, `${field}.soLuong`, item.soLuong, {
      min: 1,
      max: MAX_SO_LUONG_DICH_VU,
    });

    if (!dvksMa || !ngay || soLuong === undefined) return;

    const khoa = `${dvksMa}|${ngay}`;
    if (daCoDichVu.has(khoa)) {
      errors.push({ field, message: 'Trùng dịch vụ và ngày' });
      return;
    }
    daCoDichVu.add(khoa);
    dichVu.push({ dvks_ma: dvksMa, ngay, soLuong });
  });

  const tenKhach = str(body.tenKhach);
  if (!tenKhach) {
    errors.push({ field: 'tenKhach', message: 'Bắt buộc nhập tên khách' });
  } else if (tenKhach.length < MIN_TEN_KHACH) {
    errors.push({ field: 'tenKhach', message: `Tên khách tối thiểu ${MIN_TEN_KHACH} ký tự` });
  } else if (tenKhach.length > MAX_TEN_KHACH) {
    errors.push({ field: 'tenKhach', message: `Tên khách tối đa ${MAX_TEN_KHACH} ký tự` });
  }

  const sdt = str(body.sdt);
  if (!sdt) {
    errors.push({ field: 'sdt', message: 'Bắt buộc nhập số điện thoại' });
  } else {
    checkPhone(errors, 'sdt', sdt);
  }

  const email = str(body.email);
  if (email) {
    checkEmail(errors, 'email', email);
    if (email.length > MAX_EMAIL) {
      errors.push({ field: 'email', message: `Email tối đa ${MAX_EMAIL} ký tự` });
    }
  }

  const ghiChu = optionalStr(body.ghiChu);
  if (ghiChu && ghiChu.length > MAX_GHI_CHU) {
    errors.push({ field: 'ghiChu', message: `Ghi chú tối đa ${MAX_GHI_CHU} ký tự` });
  }

  if (errors.length) fail(errors);

  return {
    phong_ma: phongMa,
    phong,
    dichVu,
    tenKhach,
    sdt,
    email: email || null,
    ghiChu: ghiChu || null,
  };
}

/** `:hdksMa` trên URL. */
function validateHdksMa(raw) {
  const ma = str(raw);
  if (!EMAIL_MAU.test(ma)) {
    fail([{ field: 'hdksMa', message: 'Mã đơn không hợp lệ' }]);
  }
  return ma;
}

/**
 * Danh sách đơn của khách: phân trang + lọc trạng thái (`DH-06`).
 *
 * `ttd` không chặn theo danh sách cứng — trạng thái là **dữ liệu** bảng `trangthaidon` (nhờ
 * vậy thêm `TTD03 Hoàn thành` là bộ lọc tự có, không phải sửa code). Mã sai định dạng ⇒
 * `422`; mã đúng định dạng nhưng không tồn tại ⇒ danh sách rỗng.
 */
function validateDonCuaToiQuery(query = {}) {
  const errors = [];
  const ttd = str(query.ttd) || null;

  if (ttd && !EMAIL_MAU.test(ttd)) {
    errors.push({ field: 'ttd', message: 'Mã trạng thái không hợp lệ' });
  }

  if (errors.length) fail(errors);
  return { ...parsePaging(query), ttd };
}

/**
 * Danh sách đơn của khách sạn: phân trang + lọc trạng thái + tìm kiếm.
 * `ttd` không chặn theo danh sách cứng — trạng thái là dữ liệu bảng `trangthaidon`.
 */
function validateDonCuaKhachSanQuery(query = {}) {
  const errors = [];
  const q = str(query.q) || null;
  const ttd = str(query.ttd) || null;

  if (q && q.length > MAX_TIM_KIEM) {
    errors.push({ field: 'q', message: `Từ khoá tìm kiếm tối đa ${MAX_TIM_KIEM} ký tự` });
  }
  if (ttd && !EMAIL_MAU.test(ttd)) {
    errors.push({ field: 'ttd', message: 'Mã trạng thái không hợp lệ' });
  }

  if (errors.length) fail(errors);
  return { ...parsePaging(query), q, ttd };
}

module.exports = {
  validateTaoDon,
  validateHdksMa,
  validateDonCuaToiQuery,
  validateDonCuaKhachSanQuery,
  SO_NGAY_TOI_DA,
  MAX_DONG_PHONG,
  MAX_DONG_DICH_VU,
};
