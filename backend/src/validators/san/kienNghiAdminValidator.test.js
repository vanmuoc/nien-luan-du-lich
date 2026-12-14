// src/validators/san/kienNghiAdminValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateKienNghiAdminId,
  validateKienNghiAdminListQuery,
  validateKienNghiAdminReply,
} = require('./kienNghiAdminValidator');

test('kienNghi admin list: mặc định trang 1 / 20 dòng, không lọc', () => {
  assert.deepEqual(validateKienNghiAdminListQuery({}), {
    page: 1,
    pageSize: 20,
    limit: 20,
    offset: 0,
    q: null,
    trangThai: 'all',
    ksMa: null,
  });
});

test('kienNghi admin list: lọc theo khách sạn và trạng thái', () => {
  const result = validateKienNghiAdminListQuery({
    ksMa: 'KS0000003',
    trangThai: 'TTKN03',
    q: 'ảnh phòng',
  });
  assert.equal(result.ksMa, 'KS0000003');
  assert.equal(result.trangThai, 'TTKN03');
  assert.equal(result.q, 'ảnh phòng');
});

test('kienNghi admin list: mã khách sạn quá 10 ký tự ⇒ 422', () => {
  assert.throws(
    () => validateKienNghiAdminListQuery({ ksMa: 'KS000000311' }),
    (error) => error.errors.some((item) => item.field === 'ksMa')
  );
});

test('kienNghi admin list: trạng thái lạ ⇒ 422', () => {
  assert.throws(
    () => validateKienNghiAdminListQuery({ trangThai: 'closed' }),
    (error) => error.errors.some((item) => item.field === 'trangThai')
  );
});

test('kienNghi admin reply: rỗng ⇒ 422, hợp lệ thì trim', () => {
  assert.throws(
    () => validateKienNghiAdminReply({ noidung: '  ' }),
    (error) => error.errors[0].field === 'noidung'
  );
  assert.deepEqual(validateKienNghiAdminReply({ noidung: '  Đã xử lý  ' }), {
    noidung: 'Đã xử lý',
  });
});

test('kienNghi admin reply: quá 5000 ký tự ⇒ 422', () => {
  assert.throws(
    () => validateKienNghiAdminReply({ noidung: 'x'.repeat(5001) }),
    (error) => error.errors.some((item) => item.field === 'noidung')
  );
});

test('kienNghi admin id: quá 10 ký tự ⇒ 422', () => {
  assert.throws(
    () => validateKienNghiAdminId('KN000000001'),
    (error) => error.status === 422 && error.errors[0].field === 'id'
  );
});
