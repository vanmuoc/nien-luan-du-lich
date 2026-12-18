// src/validators/khachsan/thongKeKSValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { parsePaging } = require('../../shared/utils/paging');
const { formatDateOnly } = require('../../shared/utils/dateOnly');
const {
  CHE_DO_DOANH_THU,
  ALIAS_CHE_DO,
  TRANG_THAI_DOANH_THU,
  NHOM_THOI_GIAN,
  NHOM_DOANH_THU,
  laNgayHopLe,
} = require('../../shared/utils/thongKe');
const { str } = require('../common');

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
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

/** Khoảng ngày: mặc định tháng hiện tại; thiếu một đầu thì suy ra đầu còn lại. */
function docKhoangNgay(query, errors) {
  const homNay = formatDateOnly(new Date());
  let tuNgay = docNgay(query, 'tuNgay', errors);
  let denNgay = docNgay(query, 'denNgay', errors);

  if (!tuNgay && !denNgay) {
    tuNgay = ngayDauThang();
    denNgay = homNay;
  } else if (!tuNgay) {
    tuNgay = `${denNgay.slice(0, 7)}-01`;
  } else if (!denNgay) {
    denNgay = homNay;
  }

  if (tuNgay && denNgay && tuNgay > denNgay) {
    errors.push({ field: 'tuNgay', message: 'Từ ngày phải trước hoặc bằng đến ngày' });
  }

  return { tuNgay, denNgay };
}

function docCheDo(raw) {
  const value = str(raw);
  if (!value) return 'ks_nhan';
  // `khach_san_nhan` và `sau_phi` là tên cũ; `sau_phi` nay **chính là** `ks_nhan`
  // (trước đây trừ phí sàn lần thứ hai nên thấp hơn thực nhận - `TK-03`).
  const alias = ALIAS_CHE_DO[value] || value;
  return CHE_DO_DOANH_THU.includes(alias) ? alias : null;
}

function docTrangThai(raw) {
  const value = str(raw);
  if (!value) return 'da_tt';
  const alias = value === 'all' ? 'tat_ca' : value;
  return TRANG_THAI_DOANH_THU.includes(alias) ? alias : null;
}

function docNhom(raw, danhSach, macDinh, field, errors) {
  const value = str(raw);
  if (!value) return macDinh;
  if (!danhSach.includes(value)) {
    errors.push({ field, message: 'Nhóm thống kê không hợp lệ' });
    return null;
  }
  return value;
}

/** Bộ lọc chung của mọi endpoint doanh thu. */
function docBoLoc(query) {
  const errors = [];
  const { tuNgay, denNgay } = docKhoangNgay(query, errors);

  const cheDo = docCheDo(query.cheDo);
  if (!cheDo) {
    errors.push({
      field: 'cheDo',
      message: `Cách tính phải là một trong: ${CHE_DO_DOANH_THU.join(', ')}`,
    });
  }

  const trangThai = docTrangThai(query.trangThai);
  if (!trangThai) {
    errors.push({
      field: 'trangThai',
      message: `Trạng thái hóa đơn phải là một trong: ${TRANG_THAI_DOANH_THU.join(', ')}`,
    });
  }

  if (errors.length) fail(errors);
  return { tuNgay, denNgay, cheDo, trangThai };
}

/** GET /api/thong-ke-ks/doanh-thu/tong-quan */
function validateDoanhThuTongQuanQuery(query = {}) {
  return docBoLoc(query);
}

/** GET /api/thong-ke-ks/doanh-thu/theo-thoi-gian */
function validateDoanhThuThoiGianQuery(query = {}) {
  const errors = [];
  const boLoc = docBoLocWithoutThrow(query, errors);
  const nhom = docNhom(query.nhom, NHOM_THOI_GIAN, 'ngay', 'nhom', errors);
  if (errors.length) fail(errors);
  return { ...boLoc, nhom, ...parsePaging(query) };
}

/** GET /api/thong-ke-ks/doanh-thu/theo-nhom */
function validateDoanhThuNhomQuery(query = {}) {
  const errors = [];
  const boLoc = docBoLocWithoutThrow(query, errors);
  const nhom = docNhom(query.nhom, NHOM_DOANH_THU, 'khu', 'nhom', errors);
  if (errors.length) fail(errors);
  return { ...boLoc, nhom, ...parsePaging(query) };
}

/**
 * `docBoLoc` ném lỗi ngay; hai validator có thêm `nhom` cần gom lỗi một lần
 * để client thấy đủ trường sai. Bản này không ném, trả object kèm errors.
 */
function docBoLocWithoutThrow(query, errors) {
  const { tuNgay, denNgay } = docKhoangNgay(query, errors);

  const cheDo = docCheDo(query.cheDo);
  if (!cheDo) {
    errors.push({
      field: 'cheDo',
      message: `Cách tính phải là một trong: ${CHE_DO_DOANH_THU.join(', ')}`,
    });
  }

  const trangThai = docTrangThai(query.trangThai);
  if (!trangThai) {
    errors.push({
      field: 'trangThai',
      message: `Trạng thái hóa đơn phải là một trong: ${TRANG_THAI_DOANH_THU.join(', ')}`,
    });
  }

  return { tuNgay, denNgay, cheDo, trangThai };
}

module.exports = {
  validateDoanhThuTongQuanQuery,
  validateDoanhThuThoiGianQuery,
  validateDoanhThuNhomQuery,
};
