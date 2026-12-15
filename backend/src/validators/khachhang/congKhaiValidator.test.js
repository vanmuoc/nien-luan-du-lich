// src/validators/khachhang/congKhaiValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validatePhongCongKhaiListQuery,
  validatePhongMaParam,
  validateChiTietPhongQuery,
} = require('./congKhaiValidator');

const laLoi422 = (field) => (error) =>
  error.status === 422 &&
  error.code === 'VALIDATION_ERROR' &&
  error.errors.some((item) => item.field === field);

test('danh sách: mặc định page 1, pageSize 20 (parsePaging)', () => {
  const result = validatePhongCongKhaiListQuery({});
  assert.equal(result.page, 1);
  assert.equal(result.pageSize, 20);
  assert.equal(result.limit, 20);
  assert.equal(result.offset, 0);
  assert.equal(result.q, null);
  assert.equal(result.tinh, null);
});

test('danh sách: pageSize=1000 bị kẹp về 100 (API-07)', () => {
  const result = validatePhongCongKhaiListQuery({ page: '3', pageSize: '1000' });
  assert.equal(result.page, 3);
  assert.equal(result.pageSize, 100);
  assert.equal(result.offset, 200);
});

test('danh sách: từ khoá > 50 ký tự ⇒ 422', () => {
  assert.throws(
    () => validatePhongCongKhaiListQuery({ q: 'a'.repeat(51) }),
    laLoi422('q')
  );
});

test('danh sách: mã tỉnh > 10 ký tự ⇒ 422', () => {
  assert.throws(
    () => validatePhongCongKhaiListQuery({ tinh: '12345678901' }),
    laLoi422('tinh')
  );
});

test('mã phòng: nhận mã hợp lệ, trim khoảng trắng', () => {
  assert.equal(validatePhongMaParam(' P0000140 '), 'P0000140');
});

test('mã phòng: rỗng, quá 10 ký tự hoặc có ký tự lạ ⇒ 422', () => {
  assert.throws(() => validatePhongMaParam('   '), laLoi422('phongMa'));
  assert.throws(() => validatePhongMaParam('P0000140123'), laLoi422('phongMa'));
  assert.throws(() => validatePhongMaParam('P0000-01'), laLoi422('phongMa'));
});

test('chi tiết: soNgay mặc định 14', () => {
  assert.deepEqual(validateChiTietPhongQuery({}), { soNgay: 14 });
});

test('chi tiết: soNgay 7 và 30 hợp lệ', () => {
  assert.deepEqual(validateChiTietPhongQuery({ soNgay: '7' }), { soNgay: 7 });
  assert.deepEqual(validateChiTietPhongQuery({ soNgay: 30 }), { soNgay: 30 });
});

test('chi tiết: soNgay 0, 31 hoặc chữ ⇒ 422', () => {
  assert.throws(() => validateChiTietPhongQuery({ soNgay: '0' }), laLoi422('soNgay'));
  assert.throws(() => validateChiTietPhongQuery({ soNgay: '31' }), laLoi422('soNgay'));
  assert.throws(() => validateChiTietPhongQuery({ soNgay: 'abc' }), laLoi422('soNgay'));
});
