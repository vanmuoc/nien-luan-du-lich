// src/validators/san/taiKhoanNhanTienSanValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateNhgMa,
  validateWebhookSecretBody,
  validateTaiKhoanNhanTienSanCreate,
  validateTaiKhoanNhanTienSanUpdate,
  validateTaiKhoanNhanTienSanQuery,
} = require('./taiKhoanNhanTienSanValidator');

test('validateTaiKhoanNhanTienSanCreate: nhận dữ liệu hợp lệ và trim', () => {
  assert.deepEqual(
    validateTaiKhoanNhanTienSanCreate({
      nhg_ma: ' NHG01 ',
      sotaikhoan: ' 0123456789 ',
      chutaikhoan: '  Đỗ Văn A  ',
      macdinh: true,
    }),
    {
      nhg_ma: 'NHG01',
      sotaikhoan: '0123456789',
      chutaikhoan: 'Đỗ Văn A',
      macdinh: true,
    }
  );
});

test('validateTaiKhoanNhanTienSanCreate: thiếu ngân hàng / số tài khoản ⇒ 422', () => {
  assert.throws(
    () => validateTaiKhoanNhanTienSanCreate({ sotaikhoan: '0123456789' }),
    (error) => {
      assert.equal(error.status, 422);
      assert.equal(error.code, 'VALIDATION_ERROR');
      assert.deepEqual(
        error.errors.map((item) => item.field),
        ['nhg_ma']
      );
      return true;
    }
  );

  assert.throws(() => validateTaiKhoanNhanTienSanCreate({ nhg_ma: 'NHG01' }), /Dữ liệu không hợp lệ/);
});

test('số tài khoản sàn: chỉ chữ số, 6-15 (CHECK chk_ttnt_stmdtl_stk)', () => {
  // Hẹp hơn tài khoản khách sạn (6-19 chữ + số) — dùng đúng ràng buộc của cột.
  for (const sai of ['12345', '0123456789012345', '0123 456789', 'A1b2C3', '0123-456789']) {
    assert.throws(
      () => validateTaiKhoanNhanTienSanCreate({ nhg_ma: 'NHG01', sotaikhoan: sai }),
      (error) => error.errors[0].field === 'sotaikhoan'
    );
  }

  assert.equal(
    validateTaiKhoanNhanTienSanCreate({ nhg_ma: 'NHG01', sotaikhoan: '012345678901234' })
      .sotaikhoan,
    '012345678901234'
  );
});

test('chủ tài khoản sàn quá 80 ký tự bị chặn', () => {
  assert.throws(
    () =>
      validateTaiKhoanNhanTienSanCreate({
        nhg_ma: 'NHG01',
        sotaikhoan: '0123456789',
        chutaikhoan: 'A'.repeat(81),
      }),
    (error) => error.errors[0].field === 'chutaikhoan'
  );
});

test('validateTaiKhoanNhanTienSanUpdate: không nhận/không đòi nhg_ma', () => {
  const data = validateTaiKhoanNhanTienSanUpdate({ sotaikhoan: '9704000001', macdinh: false });

  assert.deepEqual(data, { sotaikhoan: '9704000001', chutaikhoan: null, macdinh: false });
  assert.equal('nhg_ma' in data, false);

  assert.throws(
    () => validateTaiKhoanNhanTienSanUpdate({ sotaikhoan: '0123456789', macdinh: 'yes' }),
    (error) => error.errors[0].field === 'macdinh'
  );
});

test('validateTaiKhoanNhanTienSanQuery: kẹp phân trang về khoảng hợp lệ', () => {
  assert.deepEqual(validateTaiKhoanNhanTienSanQuery({}), {
    page: 1,
    pageSize: 20,
    limit: 20,
    offset: 0,
  });
  assert.deepEqual(validateTaiKhoanNhanTienSanQuery({ page: '2', pageSize: '500' }), {
    page: 2,
    pageSize: 100,
    limit: 100,
    offset: 100,
  });
});

test('dùng lại validator webhook secret của khách sạn (cùng cột 255 ký tự)', () => {
  const secret = 'sepay_stmdt_secret_2026_abc123';
  assert.deepEqual(validateWebhookSecretBody({ secret: ` ${secret} ` }), { secret });
  assert.throws(() => validateWebhookSecretBody({ secret: 'a'.repeat(256) }), /Dữ liệu/);
  assert.equal(validateNhgMa('NHG01'), 'NHG01');
});
