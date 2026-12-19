// src/validators/khachsan/phongValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { parsePaging } = require('../../shared/utils/paging');
const {
  str,
  optionalStr,
  checkRequiredText,
  readInt,
  readNumber,
  readDate,
} = require('../common');

const MAX_ROOMS_PER_REQUEST = 200;
const MAX_TEXT = 1000;
const MAX_PHONG_SO = 50;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** Chuỗi mã: chấp nhận cả số (client có thể gửi `tang_stt` dạng số). */
function toCodeText(raw) {
  if (typeof raw === 'number' && Number.isFinite(raw)) return String(raw);
  return str(raw);
}

function readCode(errors, field, raw, label, { required = false } = {}) {
  const value = toCodeText(raw);
  if (!value) {
    if (required) errors.push({ field, message: `Thiếu ${label}` });
    return null;
  }
  if (value.length > 10) errors.push({ field, message: `${label} tối đa 10 ký tự` });
  return value;
}

function validatePhongId(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'id', message: 'Thiếu mã phòng' }]);
  if (id.length > 10) fail([{ field: 'id', message: 'Mã phòng tối đa 10 ký tự' }]);
  return id;
}

function validateKsMaParam(rawId) {
  const id = str(rawId);
  if (!id) fail([{ field: 'ksMa', message: 'Thiếu mã khách sạn' }]);
  if (id.length > 10) fail([{ field: 'ksMa', message: 'Mã khách sạn tối đa 10 ký tự' }]);
  return id;
}

/** Query danh sách phòng của một tầng. */
function validateListQuery(query = {}) {
  const errors = [];
  const tangStt = readCode(errors, 'tangStt', query.tangStt, 'mã tầng', { required: true });
  if (errors.length) fail(errors);
  return { tangStt };
}

/** Query trang quản lý tổng hợp (phân trang + lọc). */
function validatePageQuery(query = {}) {
  const errors = [];
  const q = optionalStr(query.q);
  if (q && q.length > 50) errors.push({ field: 'q', message: 'Từ khoá tối đa 50 ký tự' });

  const khuMa = readCode(errors, 'khuMa', query.khuMa, 'mã khu');
  const tangStt = readCode(errors, 'tangStt', query.tangStt, 'mã tầng');
  const dmpMa = readCode(errors, 'dmpMa', query.dmpMa, 'mã danh mục phòng');
  const lpMa = readCode(errors, 'lpMa', query.lpMa, 'mã loại phòng');
  const ttdpMa = readCode(errors, 'ttdpMa', query.ttdpMa, 'mã trạng thái duyệt');
  const ttpMa = readCode(errors, 'ttpMa', query.ttpMa, 'mã trạng thái phòng');
  const ttpNgay = readDate(errors, 'ttpNgay', query.ttpNgay) || null;

  // `daiDien`: rỗng = tất cả, `true` = chỉ phòng đại diện, `false` = chỉ phòng vật lý.
  const daiDien = str(query.daiDien);
  if (daiDien && !['true', 'false'].includes(daiDien)) {
    errors.push({ field: 'daiDien', message: 'Chỉ nhận true hoặc false' });
  }
  if (errors.length) fail(errors);

  // `chiChon=true`: chỉ phòng đại diện hoặc phòng độc lập (cột chọn phòng).
  const chiChon = query.chiChon === true || query.chiChon === 'true';

  // `gomNhom=true`: phân trang theo **mục** (nhóm đại diện + phòng con, hoặc
  // phòng độc lập) để một nhóm không bị cắt ngang trang (UC-KS-PHONG-02).
  const gomNhom = query.gomNhom === true || query.gomNhom === 'true';

  // page/pageSize do `parsePaging` kẹp về khoảng hợp lệ (API-07)
  return {
    ...parsePaging(query),
    q,
    khuMa,
    tangStt,
    dmpMa,
    lpMa,
    ttdpMa,
    ttpMa,
    ttpNgay,
    daiDien: daiDien || null,
    chiChon,
    gomNhom,
  };
}

/**
 * Query bộ lọc phòng của một khách sạn (`GET /phong/by-khachsan/:ksMa/bo-loc`).
 * `ngay` bỏ trống ⇒ service lấy hôm nay cho trạng thái hoạt động.
 */
function validateBoLocQuery(query = {}) {
  const errors = [];
  const ngay = readDate(errors, 'ngay', query.ngay) || null;
  if (errors.length) fail(errors);
  return { ngay };
}

/**
 * Số/mã phòng vật lý (`phong_so`): trim, ≤ 50 ký tự, không bắt buộc ở API.
 *
 * CSDL đã ràng buộc `chk_phong_so_bat_buoc` (bắt buộc trừ phòng đại diện); API để trống
 * được để client cũ không vỡ, service tự điền theo tên hiển thị (UC-KS-PHONG-03 §4).
 */
function readPhongSo(errors, raw) {
  const value = optionalStr(raw);
  if (value && value.length > MAX_PHONG_SO) {
    errors.push({ field: 'phong_so', message: `Số phòng tối đa ${MAX_PHONG_SO} ký tự` });
  }
  return value;
}

/** Mảng mức giá theo khung giờ. */
function readRates(errors, raw, field) {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) {
    errors.push({ field, message: 'Danh sách giá không hợp lệ' });
    return [];
  }

  return raw.map((item, index) => ({
    kg_ma: readCode(errors, `${field}[${index}].kg_ma`, item?.kg_ma, 'mã khung giờ', {
      required: true,
    }),
    gp_giathue: readNumber(errors, `${field}[${index}].gp_giathue`, item?.gp_giathue) ?? 0,
  }));
}

/** Mảng đợt giá đặc biệt. */
function readDots(errors, raw) {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) {
    errors.push({ field: 'dots', message: 'Danh sách đợt giá không hợp lệ' });
    return [];
  }

  return raw.map((dot, index) => {
    const tenDot = optionalStr(dot?.ten_dot);
    if (!tenDot) errors.push({ field: `dots[${index}].ten_dot`, message: 'Thiếu tên đợt giá' });
    else if (tenDot.length > 100) {
      errors.push({ field: `dots[${index}].ten_dot`, message: 'Tên đợt tối đa 100 ký tự' });
    }

    const ngayBatDau = readDate(errors, `dots[${index}].ngay_bat_dau`, dot?.ngay_bat_dau);
    const ngayKetThuc = readDate(errors, `dots[${index}].ngay_ket_thuc`, dot?.ngay_ket_thuc);

    return {
      ten_dot: tenDot,
      ngay_bat_dau: ngayBatDau,
      ngay_ket_thuc: ngayKetThuc,
      chi_tiet: readRates(errors, dot?.chi_tiet, `dots[${index}].chi_tiet`),
    };
  });
}

/** Mảng tiện nghi kèm ảnh. */
function readAmenities(errors, raw) {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) {
    errors.push({ field: 'amenities', message: 'Danh sách tiện nghi không hợp lệ' });
    return [];
  }

  return raw.map((amenity, index) => ({
    tn_ma: readCode(errors, `amenities[${index}].tn_ma`, amenity?.tn_ma, 'mã tiện nghi', {
      required: true,
    }),
    images: Array.isArray(amenity?.images)
      ? amenity.images.map((image, imageIndex) => ({
          link: optionalStr(image?.link),
          mota: optionalStr(image?.mota),
          anhchinh: image?.anhchinh === true || image?.anhchinh === 'true',
        }))
      : [],
  }));
}

/** Mảng ảnh phòng (đã upload trước khi tạo phòng). */
function readRoomImages(errors, raw) {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) {
    errors.push({ field: 'images', message: 'Danh sách ảnh phòng không hợp lệ' });
    return [];
  }
  if (raw.length > 20) {
    errors.push({ field: 'images', message: 'Mỗi phòng chỉ được tối đa 20 ảnh' });
  }

  return raw.map((image, index) => {
    const link = optionalStr(image?.link);
    if (!link) {
      errors.push({ field: `images[${index}].link`, message: 'Thiếu đường dẫn ảnh' });
    } else if (!link.startsWith('/uploads/')) {
      errors.push({
        field: `images[${index}].link`,
        message: 'Đường dẫn ảnh phải bắt đầu bằng /uploads/',
      });
    } else if (link.length > 500) {
      errors.push({ field: `images[${index}].link`, message: 'Đường dẫn ảnh tối đa 500 ký tự' });
    }

    const mota = optionalStr(image?.mota);
    if (mota && mota.length > 255) {
      errors.push({ field: `images[${index}].mota`, message: 'Mô tả ảnh tối đa 255 ký tự' });
    }

    return {
      link,
      mota,
      anhchinh: image?.anhchinh === true || image?.anhchinh === 'true',
      sothutu: index,
    };
  });
}

/**
 * Diện tích phòng (m²) cho cột `phong.phong_dientich numeric(5,1)`
 * (UC-KS-PHONG-03 §4): số thực `1..9999.9`, làm tròn 1 chữ số thập phân.
 * Bỏ trống ⇒ `null` (không bắt buộc, dữ liệu cũ vẫn hợp lệ).
 */
function readDienTich(errors, raw) {
  if (raw === undefined) return undefined;
  if (raw === null || raw === '') return null;
  const value = readNumber(errors, 'phong_dientich', raw, { min: 1, max: 9999.9 });
  if (value === undefined) return undefined; // đã ghi lỗi
  // Làm tròn tại biên để không vượt scale của cột (`numeric(5,1)`).
  return Math.round(value * 10) / 10;
}

/** Body thêm phòng (một phòng, dải phòng hoặc phòng đại diện + phòng con). */
function validateCreateBody(body = {}) {
  const errors = [];
  const mode = str(body.mode) || 'single';
  if (!['single', 'bulk', 'representative'].includes(mode)) {
    errors.push({ field: 'mode', message: 'Chế độ tạo phòng không hợp lệ' });
  }

  const tangStt = readCode(errors, 'tang_stt', body.tang_stt, 'mã tầng', { required: true });
  const ndvMa = readCode(errors, 'ndv_ma', body.ndv_ma, 'ngành dịch vụ', { required: true });
  const dmpMa = readCode(errors, 'dmp_ma', body.dmp_ma, 'danh mục phòng');
  const lpMa = readCode(errors, 'lp_ma', body.lp_ma, 'loại phòng');
  const tienTo = optionalStr(body.tien_to) || '';
  const hauTo = optionalStr(body.hau_to) || '';
  if (tienTo.length > 10) errors.push({ field: 'tien_to', message: 'Tiền tố tối đa 10 ký tự' });
  if (hauTo.length > 10) errors.push({ field: 'hau_to', message: 'Hậu tố tối đa 10 ký tự' });

  const phongTen = optionalStr(body.phong_ten);
  if (mode !== 'bulk') {
    checkRequiredText(errors, 'phong_ten', body.phong_ten, 50);
  }
  // Phòng đại diện không phải phòng vật lý ⇒ luôn không có số phòng (UC-KS-PHONG-03 §4).
  // Client cũ còn gửi `phong_so` thì bỏ qua, không báo lỗi để không phá hợp đồng cũ.
  const phongSo = mode === 'representative' ? null : readPhongSo(errors, body.phong_so);

  let tuPhong;
  let denPhong;
  if (mode !== 'single') {
    tuPhong = readInt(errors, 'tu_phong', body.tu_phong, { min: 1 });
    denPhong = readInt(errors, 'den_phong', body.den_phong, { min: 1 });
    if (tuPhong !== undefined && denPhong !== undefined) {
      if (tuPhong > denPhong) {
        errors.push({ field: 'tu_phong', message: 'Từ phòng phải nhỏ hơn hoặc bằng đến phòng' });
      } else if (denPhong - tuPhong + 1 > MAX_ROOMS_PER_REQUEST) {
        errors.push({ field: 'den_phong', message: `Mỗi lần tạo tối đa ${MAX_ROOMS_PER_REQUEST} phòng` });
      }
    }
  }

  const phongSucChua = readInt(errors, 'phong_succhua', body.phong_succhua, { min: 0 });
  // Diện tích áp cho mọi phòng của lần tạo (1 phòng, cả dải, hoặc đại diện + phòng con).
  const phongDienTich = readDienTich(errors, body.phong_dientich);
  const rates = readRates(errors, body.rates, 'rates');
  const dots = readDots(errors, body.dots);
  const amenities = readAmenities(errors, body.amenities);
  // Ảnh phòng áp dụng cho cả 3 chế độ: 1 phòng, Hàng loạt (mỗi phòng trong dải
  // nhận cùng bộ ảnh) và Đại diện (chỉ phòng đại diện lưu ảnh).
  const images = readRoomImages(errors, body.images);

  if (errors.length) fail(errors);

  return {
    mode,
    tang_stt: tangStt,
    ndv_ma: ndvMa,
    dmp_ma: dmpMa,
    lp_ma: lpMa,
    phong_ten: phongTen,
    phong_so: phongSo,
    phong_succhua: phongSucChua ?? null,
    phong_dientich: phongDienTich ?? null,
    tien_to: tienTo,
    hau_to: hauTo,
    tu_phong: tuPhong,
    den_phong: denPhong,
    rates,
    dots,
    amenities,
    images,
  };
}

/** Body sửa phòng. */
function validateUpdateBody(body = {}) {
  const errors = [];
  checkRequiredText(errors, 'phong_ten', body.phong_ten, 50);
  const phongSo = readPhongSo(errors, body.phong_so);
  const ndvMa = readCode(errors, 'ndv_ma', body.ndv_ma, 'ngành dịch vụ', { required: true });
  const dmpMa = readCode(errors, 'dmp_ma', body.dmp_ma, 'danh mục phòng');
  const lpMa = readCode(errors, 'lp_ma', body.lp_ma, 'loại phòng');
  const phongSucChua = readInt(errors, 'phong_succhua', body.phong_succhua, { min: 0 });
  const phongDienTich = readDienTich(errors, body.phong_dientich);
  if (errors.length) fail(errors);

  return {
    phong_ten: str(body.phong_ten),
    phong_so: phongSo,
    phong_succhua: phongSucChua ?? null,
    phong_dientich: phongDienTich ?? null,
    dmp_ma: dmpMa,
    lp_ma: lpMa,
    ndv_ma: ndvMa,
  };
}

/** Body gửi duyệt phòng. */
function validateSubmitBody(body = {}) {
  const yeuCau = optionalStr(body.yeu_cau_ks);
  if (yeuCau && yeuCau.length > MAX_TEXT) {
    fail([{ field: 'yeu_cau_ks', message: `Yêu cầu tối đa ${MAX_TEXT} ký tự` }]);
  }
  return { yeu_cau_ks: yeuCau };
}

/**
 * Danh sách mã phòng: mảng, chuỗi JSON (FormData) hoặc `"P1,P2"` (query).
 * Tự bỏ mã trùng và chặn vượt trần một request.
 */
function readPhongMas(errors, raw) {
  let list = raw;
  if (typeof raw === 'string') {
    const text = raw.trim();
    if (!text) {
      list = [];
    } else if (text.startsWith('[')) {
      try {
        list = JSON.parse(text);
      } catch {
        errors.push({ field: 'phongMas', message: 'Danh sách phòng không hợp lệ' });
        return [];
      }
    } else {
      list = text
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
    }
  }
  if (!Array.isArray(list) || list.length === 0) {
    errors.push({ field: 'phongMas', message: 'Chưa chọn phòng' });
    return [];
  }
  if (list.length > MAX_ROOMS_PER_REQUEST) {
    errors.push({
      field: 'phongMas',
      message: `Mỗi lần chỉ xử lý tối đa ${MAX_ROOMS_PER_REQUEST} phòng`,
    });
    return [];
  }

  const result = [];
  const seen = new Set();
  list.forEach((item, index) => {
    const ma = readCode(errors, `phongMas[${index}]`, item, 'mã phòng', { required: true });
    if (!ma || seen.has(ma)) return;
    seen.add(ma);
    result.push(ma);
  });
  return result;
}

/** Query tổng hợp bảng giá hàng loạt: `?phongMas=P1,P2&ngay=YYYY-MM-DD`. */
function validateBulkGiaQuery(query = {}) {
  const errors = [];
  const phongMas = readPhongMas(errors, query.phongMas);
  // `ngay` bỏ trống ⇒ service lấy hôm nay; hộp thoại đổi ngày áp dụng thì gửi lên
  // để đọc đúng giá bán của chính ngày đó (không lấy giá hẹn tương lai).
  const ngay = readDate(errors, 'ngay', query.ngay);
  if (errors.length) fail(errors);

  return { phongMas, ngay: ngay || null };
}

/** Body cập nhật giá hàng loạt. */
function validateBulkGiaBody(body = {}) {
  const errors = [];
  const phongMas = readPhongMas(errors, body.phongMas);
  const dataArray = readRates(errors, body.dataArray, 'dataArray');
  const ngayApDung = readDate(errors, 'ngayApDung', body.ngayApDung);
  if (!ngayApDung) errors.push({ field: 'ngayApDung', message: 'Thiếu ngày áp dụng' });

  if (!dataArray.length) {
    errors.push({ field: 'dataArray', message: 'Chưa nhập mức giá nào' });
  }
  const seenKg = new Set();
  dataArray.forEach((item, index) => {
    if (Number(item.gp_giathue) <= 0) {
      errors.push({ field: `dataArray[${index}].gp_giathue`, message: 'Giá phải lớn hơn 0' });
    }
    if (seenKg.has(item.kg_ma)) {
      errors.push({ field: `dataArray[${index}].kg_ma`, message: 'Khung giờ bị trùng' });
    }
    seenKg.add(item.kg_ma);
  });

  if (errors.length) fail(errors);

  return { phongMas, dataArray, ngayApDung };
}

/** Body cập nhật tiện nghi hàng loạt (multipart/form-data). */
function validateBulkTienNghiBody(body = {}) {
  const errors = [];
  const phongMas = readPhongMas(errors, body.phongMas);
  const tnMa = readCode(errors, 'tn_ma', body.tn_ma, 'mã tiện nghi', { required: true });
  const mota = optionalStr(body.mota);
  const anhChinh = body.anhchinh === true || body.anhchinh === 'true' || body.anhchinh === '1';
  if (errors.length) fail(errors);

  return { phongMas, tn_ma: tnMa, mota, anhchinh: anhChinh };
}

module.exports = {
  validatePhongId,
  validateKsMaParam,
  validateListQuery,
  validatePageQuery,
  validateBoLocQuery,
  validateCreateBody,
  validateUpdateBody,
  validateSubmitBody,
  validateBulkGiaQuery,
  validateBulkGiaBody,
  validateBulkTienNghiBody,
};
