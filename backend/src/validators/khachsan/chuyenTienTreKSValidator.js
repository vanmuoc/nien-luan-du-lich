// src/validators/khachsan/chuyenTienTreKSValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { parsePaging, MAX_PAGE_SIZE } = require('../../shared/utils/paging');
const { str, optionalStr } = require('../common');
const {
  LTT_TRA_TRE,
  LTT_DA_HOAN_TIEN,
  LTT_BO_QUA,
} = require('../../shared/constants/thanhToan');

/**
 * Tham số của tab **Chuyển tiền trễ** (UC-KS-CHUYENTIENTRE-01, `TT-09`, `TT-10`).
 *
 * - `:lttMa` = `TT########`, cùng khuôn với mã do `codeGenerator` sinh từ
 *   `lan_thanh_toan` (`TT-01`).
 * - Bộ lọc chỉ nhận **ba** trạng thái thuộc tab + `TAT_CA`; trạng thái khác ⇒ `422` để
 *   người dùng biết link sai, không im lặng trả danh sách rỗng.
 */

const LTT_RE = /^TT[0-9]{8}$/;
const TRANG_THAI_LOC = [LTT_TRA_TRE, LTT_DA_HOAN_TIEN, LTT_BO_QUA, 'TAT_CA'];
const TRANG_THAI_XU_LY = [LTT_DA_HOAN_TIEN, LTT_BO_QUA];
const TOI_DA_TIM_KIEM = 50;
const TOI_DA_GHI_CHU = 500;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** `:lttMa` trên URL (`TT00000012`). */
function validateLttMa(raw) {
  const ma = str(raw).toUpperCase();
  if (!LTT_RE.test(ma)) {
    fail([{ field: 'lttMa', message: 'Mã thanh toán không hợp lệ' }]);
  }
  return ma;
}

/**
 * Query danh sách: phân trang phía server (`FE-PAG-04`) + bộ lọc trạng thái + từ khoá.
 * Mặc định `trangThai = TRA_TRE` — mở tab là thấy ngay việc cần làm.
 */
function validateChuyenTienTreQuery(query = {}) {
  const errors = [];
  const paging = parsePaging(query);

  const pageSize = Number(query.pageSize);
  if (Number.isFinite(pageSize) && pageSize > MAX_PAGE_SIZE) {
    errors.push({ field: 'pageSize', message: `Tối đa ${MAX_PAGE_SIZE} dòng mỗi trang` });
  }

  const rawTrangThai = str(query.trangThai ?? query.trang_thai).toUpperCase();
  const trangThai = rawTrangThai || LTT_TRA_TRE;
  if (!TRANG_THAI_LOC.includes(trangThai)) {
    errors.push({ field: 'trangThai', message: 'Trạng thái lọc không hợp lệ' });
  }

  const q = str(query.q);
  if (q.length > TOI_DA_TIM_KIEM) {
    errors.push({ field: 'q', message: `Từ khoá tối đa ${TOI_DA_TIM_KIEM} ký tự` });
  }

  if (errors.length > 0) fail(errors);

  return { ...paging, trangThai, q };
}

/** Body `PATCH`: chỉ hai trạng thái xử lý + ghi chú ≤ 500 ký tự. */
function validateXuLyBody(body = {}) {
  const errors = [];

  const trangThai = str(body.trangThai ?? body.trang_thai).toUpperCase();
  if (!TRANG_THAI_XU_LY.includes(trangThai)) {
    errors.push({ field: 'trangThai', message: 'Trạng thái xử lý không hợp lệ' });
  }

  const ghiChu = optionalStr(body.ghiChu ?? body.ghi_chu);
  if (ghiChu && ghiChu.length > TOI_DA_GHI_CHU) {
    errors.push({ field: 'ghiChu', message: `Không được vượt quá ${TOI_DA_GHI_CHU} ký tự` });
  }

  if (errors.length > 0) fail(errors);

  return { trangThai, ghiChu };
}

module.exports = {
  validateLttMa,
  validateChuyenTienTreQuery,
  validateXuLyBody,
  TRANG_THAI_LOC,
  TRANG_THAI_XU_LY,
};
