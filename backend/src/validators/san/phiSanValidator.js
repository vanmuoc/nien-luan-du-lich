// src/validators/san/phiSanValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { parsePaging } = require('../../shared/utils/paging');
const { str } = require('../common');
const {
  TTPS_CHUA_THANH_TOAN,
  TTPS_DA_THANH_TOAN,
  HAN_QUA_HAN,
  HAN_SAP_DEN_HAN,
} = require('../../shared/constants/phiSan');

/**
 * Tham số cho sổ thu phí sàn (UC-ADM-PHISAN-01, UC-KS-PHISAN-01).
 *
 * - `ttps_ma` = `PT########` (khớp cách `codeGenerator` sinh mã).
 * - `stmdtl_ma` = mã sàn trên URL webhook (cùng dạng `MA_RE` với mã khách sạn).
 * - Lọc theo **hạn trả** (`han`): `QUA_HAN` | `SAP_DEN_HAN`; không còn lọc theo kỳ tháng.
 */

const MA_RE = /^[A-Za-z0-9_]{1,10}$/;
const TTPS_RE = /^PT[0-9]{8}$/;
const TRANG_THAI = [TTPS_CHUA_THANH_TOAN, TTPS_DA_THANH_TOAN];
const HAN = [HAN_QUA_HAN, HAN_SAP_DEN_HAN];

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/** `:stmdtlMa` trên URL webhook / route sàn. */
function validateStmdtlMa(raw) {
  const ma = str(raw);
  if (!MA_RE.test(ma)) {
    fail([{ field: 'stmdtlMa', message: 'Mã sàn không hợp lệ' }]);
  }
  return ma;
}

/** `:ttpsMa` trên URL (`PT00000001`). */
function validateTtpsMa(raw) {
  const ma = str(raw).toUpperCase();
  if (!TTPS_RE.test(ma)) {
    fail([{ field: 'ttpsMa', message: 'Mã phiếu thu không hợp lệ' }]);
  }
  return ma;
}

/**
 * Query danh sách: phân trang phía server (FE-PAG-04) + lọc trạng thái / hạn trả.
 * Giá trị lạ bị **bỏ** thay vì lỗi để link cũ vẫn mở được.
 */
function validatePhiSanQuery(query = {}) {
  const paging = parsePaging(query);

  const trangThai = str(query.trangThai ?? query.trang_thai).toUpperCase();
  const han = str(query.han ?? query.qua_han).toUpperCase();

  return {
    ...paging,
    trangThai: TRANG_THAI.includes(trangThai) ? trangThai : undefined,
    han: HAN.includes(han) ? han : undefined,
  };
}

module.exports = {
  validateStmdtlMa,
  validateTtpsMa,
  validatePhiSanQuery,
  TRANG_THAI,
};
