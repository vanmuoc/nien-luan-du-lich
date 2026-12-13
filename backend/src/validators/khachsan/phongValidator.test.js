// src/validators/khachsan/phongValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { validatePageQuery, validateListQuery } = require('./phongValidator');

test('phong: query mặc định trang 1 / 20 dòng, chiChon = false', () => {
  assert.deepEqual(validatePageQuery({}), {
    page: 1,
    pageSize: 20,
    limit: 20,
    offset: 0,
    q: null,
    khuMa: null,
    tangStt: null,
    dmpMa: null,
    chiChon: false,
  });
});

test('phong: nhận chiChon=true và từ khoá đã trim', () => {
  const result = validatePageQuery({ chiChon: 'true', q: '  gia đình  ', tangStt: '3' });
  assert.equal(result.chiChon, true);
  assert.equal(result.q, 'gia đình');
  assert.equal(result.tangStt, '3');
});

test('phong: chiChon chỉ bật khi đúng true', () => {
  assert.equal(validatePageQuery({ chiChon: true }).chiChon, true);
  assert.equal(validatePageQuery({ chiChon: 'false' }).chiChon, false);
  assert.equal(validatePageQuery({ chiChon: '1' }).chiChon, false);
});

test('phong: pageSize bị kẹp tối đa 100 (API-07)', () => {
  const result = validatePageQuery({ pageSize: '500' });
  assert.equal(result.pageSize, 100);
  assert.equal(result.limit, 100);
});

test('phong: tangStt quá 10 ký tự ⇒ 422', () => {
  assert.throws(
    () => validatePageQuery({ tangStt: '12345678901' }),
    (error) =>
      error.status === 422 &&
      error.code === 'VALIDATION_ERROR' &&
      error.errors.some((item) => item.field === 'tangStt')
  );
});

test('phong: từ khoá quá 50 ký tự ⇒ 422', () => {
  assert.throws(
    () => validatePageQuery({ q: 'a'.repeat(51) }),
    (error) => error.status === 422 && error.errors[0].field === 'q'
  );
});

test('phong: thống kê dùng lại validateListQuery, bắt buộc tangStt', () => {
  assert.equal(validateListQuery({ tangStt: 4 }).tangStt, '4');
  assert.throws(
    () => validateListQuery({}),
    (error) =>
      error.status === 422 && error.errors.some((item) => item.field === 'tangStt')
  );
});
