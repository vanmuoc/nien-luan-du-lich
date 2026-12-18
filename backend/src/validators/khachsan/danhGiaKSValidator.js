// src/validators/khachsan/danhGiaKSValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { parsePaging } = require('../../shared/utils/paging');
const { formatDateOnly } = require('../../shared/utils/dateOnly');
const { laNgayHopLe } = require('../../shared/utils/thongKe');
const { str } = require('../common');

/** Hai loại nhận xét phòng/dịch vụ được phản hồi qua route cũ. */
const LOAI_DANH_GIA = ['phong', 'dichvu'];
/** Bốn loại có trong danh sách nhận xét (thêm 2 tiêu chí khách sạn - DG-11). */
const LOAI_NHAN_XET = ['phong', 'dichvu', 'vesinh', 'phucvu'];
const TRANG_THAI_PHAN_HOI = ['chua', 'da', 'tat_ca'];
const NHOM_THOI_GIAN = ['ngay', 'thang', 'nam'];
const NHOM_DANH_GIA = ['loai', 'sao', 'khu', 'phong', 'dichvu', 'danh_muc_dich_vu'];
const MA_MAU = /^[A-Za-z0-9_]{1,20}$/;
const MAX_PHAN_HOI = 1000;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** `:loai` trên URL - `phong` hoặc `dichvu`. */
function validateLoaiDanhGia(raw) {
  const loai = str(raw);
  if (!LOAI_DANH_GIA.includes(loai)) {
    fail([{ field: 'loai', message: 'Loại nhận xét không hợp lệ' }]);
  }
  return loai;
}

/** `:loai` trên URL của route tiêu chí - `vesinh` hoặc `phucvu`. */
function validateLoaiTieuChi(raw) {
  const loai = str(raw).toLowerCase();
  if (loai !== 'vesinh' && loai !== 'phucvu') {
    fail([{ field: 'loai', message: 'Chỉ phản hồi được vệ sinh hoặc phục vụ' }]);
  }
  return loai;
}

/** `:maDoiTuong` trên URL - mã phòng hoặc mã dịch vụ. */
function validateMaDoiTuong(raw) {
  const ma = str(raw);
  if (!MA_MAU.test(ma)) {
    fail([{ field: 'maDoiTuong', message: 'Mã đối tượng không hợp lệ' }]);
  }
  return ma;
}

/** Ngày đầu tháng hiện tại theo giờ máy chủ. */
function ngayDauThang() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
}

/** Đọc một ngày `YYYY-MM-DD`; rỗng/all = null. */
function docNgay(query, field, errors) {
  const text = str(query[field]);
  if (!text || text === 'all') return null;
  if (!laNgayHopLe(text)) {
    errors.push({ field, message: 'Ngày phải có dạng YYYY-MM-DD' });
    return null;
  }
  return text;
}

/** Khoảng ngày; `macDinhThang` = true thì mặc định tháng hiện tại. */
function docKhoangNgay(query, errors, macDinhThang) {
  const homNay = formatDateOnly(new Date());
  let tuNgay = docNgay(query, 'tuNgay', errors);
  let denNgay = docNgay(query, 'denNgay', errors);

  if (macDinhThang) {
    if (!tuNgay && !denNgay) {
      tuNgay = ngayDauThang();
      denNgay = homNay;
    } else if (!tuNgay) {
      tuNgay = `${denNgay.slice(0, 7)}-01`;
    } else if (!denNgay) {
      denNgay = homNay;
    }
  }

  if (tuNgay && denNgay && tuNgay > denNgay) {
    errors.push({ field: 'tuNgay', message: 'Từ ngày phải trước hoặc bằng đến ngày' });
  }

  return { tuNgay, denNgay };
}

/** Đọc mã (khu/phòng/dịch vụ/danh mục); rỗng/all = null. */
function docMa(query, field, errors) {
  const text = str(query[field]);
  if (!text || text === 'all') return null;
  if (!MA_MAU.test(text)) {
    errors.push({ field, message: 'Mã không hợp lệ' });
    return null;
  }
  return text;
}

/** Bộ lọc chung của danh sách + thống kê nhận xét. */
function docBoLoc(query, errors, macDinhThang) {
  const { tuNgay, denNgay } = docKhoangNgay(query, errors, macDinhThang);

  const loaiRaw = str(query.loai);
  const loai = !loaiRaw || loaiRaw === 'all' ? null : loaiRaw;
  if (loai && !LOAI_NHAN_XET.includes(loai)) {
    errors.push({ field: 'loai', message: 'Loại nhận xét không hợp lệ' });
  }

  const saoRaw = str(query.sao);
  let sao = null;
  if (saoRaw && saoRaw !== 'all') {
    const so = Number(saoRaw);
    if (!Number.isInteger(so) || so < 1 || so > 5) {
      errors.push({ field: 'sao', message: 'Số sao phải từ 1 đến 5' });
    } else {
      sao = so;
    }
  }

  // `chua_phan_hoi` cũ (bool) + `trang_thai_phan_hoi` mới; mới thắng khi có.
  const chuaRaw = str(query.chua_phan_hoi).toLowerCase();
  const chuaPhanHoi = chuaRaw === '1' || chuaRaw === 'true';

  // Chấp nhận cả `trangThai` (trang thống kê) và `trang_thai_phan_hoi` (API).
  const trangThaiRaw = str(query.trang_thai_phan_hoi || query.trangThai).toLowerCase();
  let trangThaiPhanHoi = null;
  if (trangThaiRaw && trangThaiRaw !== 'tat_ca' && trangThaiRaw !== 'all') {
    if (!TRANG_THAI_PHAN_HOI.includes(trangThaiRaw)) {
      errors.push({
        field: 'trang_thai_phan_hoi',
        message: `Trạng thái phản hồi phải là một trong: ${TRANG_THAI_PHAN_HOI.join(', ')}`,
      });
    } else {
      trangThaiPhanHoi = trangThaiRaw;
    }
  } else if (trangThaiRaw === 'all') {
    trangThaiPhanHoi = null;
  } else if (chuaPhanHoi) {
    trangThaiPhanHoi = 'chua';
  }

  const khuMa = docMa(query, 'khuMa', errors);
  const phongMa = docMa(query, 'phongMa', errors);
  const dvksMa = docMa(query, 'dvksMa', errors);
  const dmdvksMa = docMa(query, 'dmdvksMa', errors);

  return {
    tuNgay,
    denNgay,
    loai,
    sao,
    chuaPhanHoi,
    trangThaiPhanHoi,
    khuMa,
    phongMa,
    dvksMa,
    dmdvksMa,
  };
}

/**
 * Danh sách nhận xét của khách sạn: phân trang + bộ lọc. Không mặc định ngày
 * để trang `/hotel/danh-gia` hiện có không đổi hành vi.
 *
 * `hdksMa` (tuỳ chọn) lọc nhận xét của **một đơn** — trang chi tiết đơn khách sạn
 * (UC-KS-DONHANG-01) dùng lại chính danh sách này thay vì thêm endpoint mới.
 */
function validateDanhGiaKSQuery(query = {}) {
  const errors = [];
  const boLoc = docBoLoc(query, errors, false);
  const hdksMa = docMa(query, 'hdksMa', errors);
  if (errors.length) fail(errors);
  return { ...parsePaging(query), ...boLoc, hdksMa };
}

/**
 * Tổng quan nhận xét theo bộ lọc. Không mặc định ngày để màn `/hotel/danh-gia`
 * hiện có vẫn đếm toàn bộ nhận xét; trang thống kê tự gửi khoảng ngày.
 */
function validateDanhGiaTongQuanQuery(query = {}) {
  const errors = [];
  const boLoc = docBoLoc(query, errors, false);
  if (errors.length) fail(errors);
  return boLoc;
}

function docNhom(raw, danhSach, macDinh, errors) {
  const value = str(raw);
  if (!value) return macDinh;
  if (!danhSach.includes(value)) {
    errors.push({ field: 'nhom', message: 'Nhóm thống kê không hợp lệ' });
    return null;
  }
  return value;
}

/** Nhận xét theo ngày/tháng/năm. */
function validateDanhGiaThoiGianQuery(query = {}) {
  const errors = [];
  const boLoc = docBoLoc(query, errors, true);
  const nhom = docNhom(query.nhom, NHOM_THOI_GIAN, 'ngay', errors);
  if (errors.length) fail(errors);
  return { ...parsePaging(query), ...boLoc, nhom };
}

/** Nhận xét theo loại/sao/khu/phòng/dịch vụ/danh mục. */
function validateDanhGiaNhomQuery(query = {}) {
  const errors = [];
  const boLoc = docBoLoc(query, errors, true);
  const nhom = docNhom(query.nhom, NHOM_DANH_GIA, 'loai', errors);
  if (errors.length) fail(errors);
  return { ...parsePaging(query), ...boLoc, nhom };
}

/** Body phản hồi: bắt buộc, tối đa `MAX_PHAN_HOI` ký tự. */
function validatePhanHoiBody(body = {}) {
  const errors = [];
  const phanHoi = str(body.phan_hoi ?? body.phanHoi);

  if (!phanHoi) {
    errors.push({ field: 'phan_hoi', message: 'Bắt buộc nhập nội dung phản hồi' });
  } else if (phanHoi.length > MAX_PHAN_HOI) {
    errors.push({ field: 'phan_hoi', message: `Phản hồi tối đa ${MAX_PHAN_HOI} ký tự` });
  }

  if (errors.length) fail(errors);
  return { phan_hoi: phanHoi };
}

module.exports = {
  LOAI_DANH_GIA,
  LOAI_NHAN_XET,
  TRANG_THAI_PHAN_HOI,
  NHOM_THOI_GIAN,
  NHOM_DANH_GIA,
  MAX_PHAN_HOI,
  validateLoaiDanhGia,
  validateLoaiTieuChi,
  validateMaDoiTuong,
  validateDanhGiaKSQuery,
  validateDanhGiaTongQuanQuery,
  validateDanhGiaThoiGianQuery,
  validateDanhGiaNhomQuery,
  validatePhanHoiBody,
};
