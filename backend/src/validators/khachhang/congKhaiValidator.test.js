// src/validators/khachhang/congKhaiValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validatePhongCongKhaiListQuery,
  validatePhongMaParam,
  validateKsMaParam,
  validateChiTietPhongQuery,
  validateDichVuKhachSanQuery,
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

test('danh sách: lọc theo khách sạn và danh mục phòng, trim khoảng trắng', () => {
  const result = validatePhongCongKhaiListQuery({
    ks: ' KS00000002 ',
    dmp: ' DMP0000005 ',
    page: '2',
    pageSize: '5',
  });
  assert.equal(result.ks, 'KS00000002');
  assert.equal(result.dmp, 'DMP0000005');
  assert.equal(result.page, 2);
  assert.equal(result.pageSize, 5);
  assert.equal(result.offset, 5);
  assert.equal(result.tinh, null);
});

test('danh sách: mã khách sạn/danh mục rỗng ⇒ null (không lọc)', () => {
  const result = validatePhongCongKhaiListQuery({ ks: '  ', dmp: '' });
  assert.equal(result.ks, null);
  assert.equal(result.dmp, null);
});

test('danh sách: mã khách sạn hoặc danh mục sai định dạng ⇒ 422', () => {
  assert.throws(() => validatePhongCongKhaiListQuery({ ks: 'KS-00000002' }), laLoi422('ks'));
  assert.throws(() => validatePhongCongKhaiListQuery({ ks: 'KS000000021' }), laLoi422('ks'));
  assert.throws(() => validatePhongCongKhaiListQuery({ dmp: 'DMP 0005' }), laLoi422('dmp'));
  assert.throws(() => validatePhongCongKhaiListQuery({ dmp: 'DMP00000051' }), laLoi422('dmp'));
});

test('mã khách sạn: nhận mã hợp lệ, trim khoảng trắng', () => {
  assert.equal(validateKsMaParam(' KS00000002 '), 'KS00000002');
});

test('mã khách sạn: rỗng, quá 10 ký tự hoặc có ký tự lạ ⇒ 422', () => {
  assert.throws(() => validateKsMaParam('   '), laLoi422('ksMa'));
  assert.throws(() => validateKsMaParam(undefined), laLoi422('ksMa'));
  assert.throws(() => validateKsMaParam('KS000000021'), laLoi422('ksMa'));
  assert.throws(() => validateKsMaParam('KS 0000002'), laLoi422('ksMa'));
});

test('dịch vụ khách sạn: mặc định trang 1 / 20 dòng, không lọc danh mục', () => {
  const result = validateDichVuKhachSanQuery({});
  assert.equal(result.page, 1);
  assert.equal(result.pageSize, 20);
  assert.equal(result.limit, 20);
  assert.equal(result.offset, 0);
  assert.equal(result.dmdvks, null);
});

test('dịch vụ khách sạn: lọc danh mục + phân trang, pageSize=1000 bị kẹp về 100', () => {
  const result = validateDichVuKhachSanQuery({
    dmdvks: ' DVKS000001 ',
    page: '3',
    pageSize: '1000',
  });
  assert.equal(result.dmdvks, 'DVKS000001');
  assert.equal(result.page, 3);
  assert.equal(result.pageSize, 100);
  assert.equal(result.offset, 200);
});

test('dịch vụ khách sạn: mã danh mục sai định dạng ⇒ 422', () => {
  assert.throws(
    () => validateDichVuKhachSanQuery({ dmdvks: 'DVKS-000001' }),
    laLoi422('dmdvks')
  );
  assert.throws(
    () => validateDichVuKhachSanQuery({ dmdvks: 'DVKS0000011' }),
    laLoi422('dmdvks')
  );
});
