// src/validators/khachsan/khachSanValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateKhachSanListQuery,
  validateKhachSanLookupQuery,
} = require('./khachSanValidator');

test('khachSan list: nhận bộ lọc tỉnh / xã cùng phân trang', () => {
  const result = validateKhachSanListQuery({
    page: '2',
    pageSize: '10',
    th_ma: '33',
    xa_ma: '12091',
  });
  assert.equal(result.page, 2);
  assert.equal(result.limit, 10);
  assert.equal(result.th_ma, '33');
  assert.equal(result.xa_ma, '12091');
});

test('khachSan list: mã xã quá 10 ký tự ⇒ 422', () => {
  assert.throws(
    () => validateKhachSanListQuery({ xa_ma: '12345678901' }),
    (error) =>
      error.status === 422 &&
      error.code === 'VALIDATION_ERROR' &&
      error.errors.some((item) => item.field === 'xa_ma')
  );
});

test('khachSan lookup: bắt buộc xa_ma', () => {
  assert.throws(
    () => validateKhachSanLookupQuery({}),
    (error) =>
      error.status === 422 &&
      error.code === 'VALIDATION_ERROR' &&
      error.errors[0].field === 'xa_ma'
  );
});

test('khachSan lookup: trả mã xã đã trim', () => {
  assert.deepEqual(validateKhachSanLookupQuery({ xa_ma: ' 12091 ' }), { xa_ma: '12091' });
});
