// src/validators/san/phiSanValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateStmdtlMa,
  validateTtpsMa,
  validatePhiSanQuery,
} = require('./phiSanValidator');

/** Bắt lỗi 422 và trả danh sách `field` để so sánh gọn. */
function fields(error) {
  assert.equal(error.status, 422);
  assert.equal(error.code, 'VALIDATION_ERROR');
  return error.errors.map((item) => item.field);
}

test('validateTtpsMa: nhận PT + 8 chữ số, viết hoa lại mã người dùng gõ', () => {
  assert.equal(validateTtpsMa('PT00000001'), 'PT00000001');
  assert.equal(validateTtpsMa(' pt00000012 '), 'PT00000012');

  for (const sai of ['PT1', 'PT000000011', 'TT00000001', '', 'PT0000000A']) {
    assert.throws(() => validateTtpsMa(sai), (error) => fields(error).includes('ttpsMa'));
  }
});

test('validateStmdtlMa: mã sàn ≤10 ký tự chữ/số/gạch dưới', () => {
  assert.equal(validateStmdtlMa(' ST00000002 '), 'ST00000002');

  for (const sai of ['', 'ST000000021', 'ST-0000002']) {
    assert.throws(() => validateStmdtlMa(sai), (error) => fields(error).includes('stmdtlMa'));
  }
});

test('validatePhiSanQuery: kẹp phân trang và bỏ giá trị lạ thay vì lỗi', () => {
  assert.deepEqual(validatePhiSanQuery({}), {
    page: 1,
    pageSize: 20,
    limit: 20,
    offset: 0,
    trangThai: undefined,
    han: undefined,
  });

  assert.deepEqual(validatePhiSanQuery({ page: '3', pageSize: '500' }), {
    page: 3,
    pageSize: 100,
    limit: 100,
    offset: 200,
    trangThai: undefined,
    han: undefined,
  });

  // Link cũ / người dùng sửa tay trên URL không được làm trang lỗi.
  assert.equal(validatePhiSanQuery({ trangThai: 'DA_THANH_TOAN' }).trangThai, 'DA_THANH_TOAN');
  assert.equal(validatePhiSanQuery({ trang_thai: 'chua_thanh_toan' }).trangThai, 'CHUA_THANH_TOAN');
  assert.equal(validatePhiSanQuery({ trangThai: 'BAT_KY' }).trangThai, undefined);
});

test('validatePhiSanQuery: lọc hạn chỉ nhận QUA_HAN / SAP_DEN_HAN', () => {
  assert.equal(validatePhiSanQuery({ han: 'qua_han' }).han, 'QUA_HAN');
  assert.equal(validatePhiSanQuery({ qua_han: 'sap_den_han' }).han, 'SAP_DEN_HAN');

  // Kỳ tháng không còn là bộ lọc: tham số cũ bị bỏ, không gây 422.
  assert.equal(validatePhiSanQuery({ ky: '2026-12' }).han, undefined);
  assert.equal(validatePhiSanQuery({ han: '2026-12' }).han, undefined);
  assert.equal(validatePhiSanQuery({ han: 'BAT_KY' }).han, undefined);
});
