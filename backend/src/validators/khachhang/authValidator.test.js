// src/validators/khachhang/authValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { validateCustomerRegister, validateCustomerLogin } = require('./authValidator');

const HOP_LE = {
  KH_Ten: 'Nguyễn Văn A',
  KH_Email: 'a@example.com',
  KH_SDT: '0912345678',
  password: '1QAZ2wsx?',
};

const laLoi422 = (field) => (error) =>
  error.status === 422 &&
  error.code === 'VALIDATION_ERROR' &&
  error.errors.some((item) => item.field === field);

test('đăng ký: chuẩn hoá email lowercase + trim, giữ mật khẩu nguyên bản', () => {
  const result = validateCustomerRegister({
    ...HOP_LE,
    KH_Ten: '  Nguyễn Văn A  ',
    KH_Email: '  A@Example.COM ',
  });
  assert.deepEqual(result, {
    KH_Ten: 'Nguyễn Văn A',
    KH_Email: 'a@example.com',
    KH_SDT: '0912345678',
    password: '1QAZ2wsx?',
  });
});

test('đăng ký: bỏ trống số điện thoại ⇒ null (cột cho phép NULL)', () => {
  const result = validateCustomerRegister({ ...HOP_LE, KH_SDT: '   ' });
  assert.equal(result.KH_SDT, null);
});

test('đăng ký: mật khẩu 7 ký tự ⇒ 422 ở trường password', () => {
  assert.throws(
    () => validateCustomerRegister({ ...HOP_LE, password: '1234567' }),
    laLoi422('password')
  );
});

test('đăng ký: mật khẩu 8 ký tự ⇒ hợp lệ', () => {
  const result = validateCustomerRegister({ ...HOP_LE, password: '12345678' });
  assert.equal(result.password, '12345678');
});

test('đăng ký: mật khẩu quá 72 byte ⇒ 422 (bcrypt cắt ngầm)', () => {
  assert.throws(
    () => validateCustomerRegister({ ...HOP_LE, password: 'a'.repeat(73) }),
    laLoi422('password')
  );
});

test('đăng ký: email sai định dạng ⇒ 422', () => {
  assert.throws(
    () => validateCustomerRegister({ ...HOP_LE, KH_Email: 'a@b' }),
    laLoi422('KH_Email')
  );
});

test('đăng ký: email quá 100 ký tự ⇒ 422', () => {
  const dai = `${'a'.repeat(95)}@example.com`; // 107 ký tự
  assert.throws(
    () => validateCustomerRegister({ ...HOP_LE, KH_Email: dai }),
    laLoi422('KH_Email')
  );
});

test('đăng ký: thiếu họ tên ⇒ 422', () => {
  assert.throws(
    () => validateCustomerRegister({ ...HOP_LE, KH_Ten: '   ' }),
    laLoi422('KH_Ten')
  );
});

test('đăng ký: số điện thoại sai định dạng ⇒ 422', () => {
  assert.throws(
    () => validateCustomerRegister({ ...HOP_LE, KH_SDT: 'abc' }),
    laLoi422('KH_SDT')
  );
});

test('đăng nhập: chỉ cần email + mật khẩu, email chuẩn hoá lowercase', () => {
  const result = validateCustomerLogin({ KH_Email: ' A@Example.com ', password: 'x' });
  assert.deepEqual(result, { KH_Email: 'a@example.com', password: 'x' });
});

test('đăng nhập: không áp mức tối thiểu 8 ký tự (tài khoản cũ vẫn vào được)', () => {
  const result = validateCustomerLogin({ KH_Email: 'a@example.com', password: 'abc' });
  assert.equal(result.password, 'abc');
});

test('đăng nhập: thiếu email hoặc mật khẩu ⇒ 422', () => {
  assert.throws(
    () => validateCustomerLogin({ KH_Email: '', password: '1QAZ2wsx?' }),
    laLoi422('KH_Email')
  );
  assert.throws(
    () => validateCustomerLogin({ KH_Email: 'a@example.com', password: '' }),
    laLoi422('password')
  );
});
