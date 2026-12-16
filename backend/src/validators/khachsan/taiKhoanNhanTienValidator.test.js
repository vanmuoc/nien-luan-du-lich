// src/validators/khachsan/taiKhoanNhanTienValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateNhgMa,
  validateTaiKhoanNhanTienCreate,
  validateTaiKhoanNhanTienUpdate,
  validateTaiKhoanNhanTienQuery,
  validateWebhookSecretBody,
} = require('./taiKhoanNhanTienValidator');

test('validateTaiKhoanNhanTienCreate: nhận dữ liệu hợp lệ và trim', () => {
  const data = validateTaiKhoanNhanTienCreate({
    nhg_ma: ' NHG01 ',
    sotaikhoan: ' 0123456789 ',
    chutaikhoan: '  Đỗ Văn A  ',
    macdinh: true,
  });

  assert.deepEqual(data, {
    nhg_ma: 'NHG01',
    sotaikhoan: '0123456789',
    chutaikhoan: 'Đỗ Văn A',
    macdinh: true,
  });
});

test('validateTaiKhoanNhanTienCreate: thiếu ngân hàng / số tài khoản ⇒ 422', () => {
  assert.throws(() => validateTaiKhoanNhanTienCreate({ sotaikhoan: '0123456789' }), (error) => {
    assert.equal(error.status, 422);
    assert.equal(error.code, 'VALIDATION_ERROR');
    assert.deepEqual(
      error.errors.map((item) => item.field),
      ['nhg_ma']
    );
    return true;
  });

  assert.throws(() => validateTaiKhoanNhanTienCreate({ nhg_ma: 'NHG01' }), /Dữ liệu không hợp lệ/);
});

test('validator: số tài khoản phải 6-19 ký tự chữ/số (CHECK của CSDL)', () => {
  for (const sai of ['12345', '0123 456789', '0123-456789', 'A'.repeat(20)]) {
    assert.throws(
      () => validateTaiKhoanNhanTienCreate({ nhg_ma: 'NHG01', sotaikhoan: sai }),
      (error) => error.errors[0].field === 'sotaikhoan'
    );
  }

  assert.equal(
    validateTaiKhoanNhanTienCreate({ nhg_ma: 'NHG01', sotaikhoan: 'A1b2C3' }).sotaikhoan,
    'A1b2C3'
  );
});

test('validateTaiKhoanNhanTienCreate: chủ tài khoản quá 80 ký tự bị chặn', () => {
  assert.throws(
    () =>
      validateTaiKhoanNhanTienCreate({
        nhg_ma: 'NHG01',
        sotaikhoan: '0123456789',
        chutaikhoan: 'A'.repeat(81),
      }),
    (error) => error.errors[0].field === 'chutaikhoan'
  );
});

test('validateTaiKhoanNhanTienUpdate: không nhận/không đòi nhg_ma', () => {
  const data = validateTaiKhoanNhanTienUpdate({ sotaikhoan: '9704000001', macdinh: false });

  assert.deepEqual(data, {
    sotaikhoan: '9704000001',
    chutaikhoan: null,
    macdinh: false,
  });
  assert.equal('nhg_ma' in data, false);
});

test('readBoolean: giá trị lạ bị chặn', () => {
  assert.throws(
    () => validateTaiKhoanNhanTienUpdate({ sotaikhoan: '0123456789', macdinh: 'yes' }),
    (error) => error.errors[0].field === 'macdinh'
  );
});

test('validateNhgMa: chặn mã rỗng hoặc quá 10 ký tự', () => {
  assert.equal(validateNhgMa('NHG01'), 'NHG01');

  // Thông điệp chung 'Dữ liệu không hợp lệ' như mọi validator khác; chi tiết nằm ở `errors`.
  for (const sai of ['', 'NHG01-00002']) {
    assert.throws(
      () => validateNhgMa(sai),
      (error) => {
        assert.equal(error.status, 422);
        assert.equal(error.code, 'VALIDATION_ERROR');
        assert.deepEqual(error.errors, [{ field: 'nhgMa', message: 'Mã ngân hàng không hợp lệ' }]);
        return true;
      }
    );
  }
});

test('validateTaiKhoanNhanTienQuery: kẹp phân trang về khoảng hợp lệ', () => {
  assert.deepEqual(validateTaiKhoanNhanTienQuery({}), {
    page: 1,
    pageSize: 20,
    limit: 20,
    offset: 0,
  });
  assert.deepEqual(validateTaiKhoanNhanTienQuery({ page: '2', pageSize: '500' }), {
    page: 2,
    pageSize: 100,
    limit: 100,
    offset: 100,
  });
});

test('validateWebhookSecretBody: nhận secret do SePay sinh và trim hai đầu', () => {
  // Secret thật của SePay là chuỗi dài, không khoảng trắng.
  const secret = '9f2c3c1d8b7a4e6f90ab12cd34ef5678';
  assert.deepEqual(validateWebhookSecretBody({ secret: `  ${secret}  ` }), { secret });
  assert.deepEqual(validateWebhookSecretBody({ webhook_secret: secret }), { secret });
});

test('validateWebhookSecretBody: chặn rỗng / quá ngắn / có khoảng trắng / quá dài', () => {
  for (const body of [{}, { secret: '   ' }, { secret: 'a'.repeat(7) }, { secret: 'abc def ghi' }, { secret: 'a'.repeat(256) }]) {
    assert.throws(
      () => validateWebhookSecretBody(body),
      (error) => {
        assert.equal(error.status, 422);
        assert.equal(error.code, 'VALIDATION_ERROR');
        assert.equal(error.errors[0].field, 'secret');
        return true;
      }
    );
  }
});
