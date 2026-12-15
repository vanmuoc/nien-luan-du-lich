// src/validators/khachhang/accountValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateCustomerProfileUpdate,
  validateCustomerPasswordUpdate,
  validateCustomerAddress,
} = require('./accountValidator');

const laLoi422 = (field) => (error) =>
  error.status === 422 &&
  error.code === 'VALIDATION_ERROR' &&
  error.errors.some((item) => item.field === field);

test('hồ sơ: trim họ tên, bỏ trống SĐT ⇒ null, giới tính/ngày sinh mặc định null', () => {
  const result = validateCustomerProfileUpdate({
    KH_Ten: '  Lưu Văn Mược  ',
    KH_SDT: '   ',
    KH_GioiTinh: '',
    KH_NgaySinh: '',
  });
  assert.deepEqual(result, {
    KH_Ten: 'Lưu Văn Mược',
    KH_SDT: null,
    KH_GioiTinh: null,
    KH_NgaySinh: null,
  });
});

test('hồ sơ: nhận giới tính dạng chuỗi "true"/"false" và ngày YYYY-MM-DD', () => {
  const result = validateCustomerProfileUpdate({
    KH_Ten: 'Lưu Văn Mược',
    KH_SDT: '0912345678',
    KH_GioiTinh: 'true',
    KH_NgaySinh: '2003-05-16',
  });
  assert.equal(result.KH_GioiTinh, true);
  assert.equal(result.KH_NgaySinh, '2003-05-16');
});

test('hồ sơ: giới tính false giữ nguyên false (không bị đổi thành null)', () => {
  const result = validateCustomerProfileUpdate({ KH_Ten: 'A', KH_GioiTinh: false });
  assert.equal(result.KH_GioiTinh, false);
});

test('hồ sơ: thiếu họ tên ⇒ 422 ở KH_Ten', () => {
  assert.throws(() => validateCustomerProfileUpdate({ KH_Ten: '   ' }), laLoi422('KH_Ten'));
});

test('hồ sơ: họ tên quá 50 ký tự ⇒ 422', () => {
  assert.throws(
    () => validateCustomerProfileUpdate({ KH_Ten: 'a'.repeat(51) }),
    laLoi422('KH_Ten')
  );
});

test('hồ sơ: SĐT sai định dạng ⇒ 422', () => {
  assert.throws(
    () => validateCustomerProfileUpdate({ KH_Ten: 'A', KH_SDT: 'abc' }),
    laLoi422('KH_SDT')
  );
});

test('hồ sơ: giới tính không phải đúng/sai ⇒ 422', () => {
  assert.throws(
    () => validateCustomerProfileUpdate({ KH_Ten: 'A', KH_GioiTinh: 'nam' }),
    laLoi422('KH_GioiTinh')
  );
});

test('hồ sơ: ngày sinh sai định dạng ⇒ 422', () => {
  assert.throws(
    () => validateCustomerProfileUpdate({ KH_Ten: 'A', KH_NgaySinh: '16/05/2003' }),
    laLoi422('KH_NgaySinh')
  );
});

test('đổi mật khẩu: mật khẩu mới 7 ký tự ⇒ 422 ở newPassword', () => {
  assert.throws(
    () => validateCustomerPasswordUpdate({ currentPassword: '1QAZ2wsx?', newPassword: '1234567' }),
    laLoi422('newPassword')
  );
});

test('đổi mật khẩu: mật khẩu mới quá 72 byte ⇒ 422', () => {
  assert.throws(
    () => validateCustomerPasswordUpdate({ currentPassword: '1QAZ2wsx?', newPassword: 'a'.repeat(73) }),
    laLoi422('newPassword')
  );
});

test('đổi mật khẩu: thiếu mật khẩu hiện tại ⇒ 422 ở currentPassword', () => {
  assert.throws(
    () => validateCustomerPasswordUpdate({ currentPassword: '', newPassword: '1QAZ2wsx?' }),
    laLoi422('currentPassword')
  );
});

test('đổi mật khẩu: giữ nguyên khoảng trắng trong mật khẩu', () => {
  const result = validateCustomerPasswordUpdate({
    currentPassword: ' cu ',
    newPassword: ' moi 12345 ',
  });
  assert.equal(result.currentPassword, ' cu ');
  assert.equal(result.newPassword, ' moi 12345 ');
});

test('địa chỉ: thiếu xã ⇒ 422 ở XA_Ma', () => {
  assert.throws(() => validateCustomerAddress({ XA_Ma: '   ' }), laLoi422('XA_Ma'));
});

test('địa chỉ: mã xã quá 10 ký tự ⇒ 422', () => {
  assert.throws(
    () => validateCustomerAddress({ XA_Ma: '12345678901' }),
    laLoi422('XA_Ma')
  );
});

test('địa chỉ: mô tả/GPS bỏ trống ⇒ null, mã xã được trim', () => {
  const result = validateCustomerAddress({
    XA_Ma: ' 12091 ',
    DC_MoTa: '  ',
    DC_GPS: '',
  });
  assert.deepEqual(result, { XA_Ma: '12091', DC_MoTa: null, DC_GPS: null });
});
