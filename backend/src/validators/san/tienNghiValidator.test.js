// src/validators/san/tienNghiValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { validateTienNghiListQuery } = require('./tienNghiValidator');

test('tienNghi list: mặc định không lọc, trang 1 / 20 dòng', () => {
  assert.deepEqual(validateTienNghiListQuery({}), {
    page: 1,
    pageSize: 20,
    limit: 20,
    offset: 0,
    q: null,
    th_ma: null,
    xa_ma: null,
    ks_ma: null,
  });
});

test('tienNghi list: nhận bộ lọc tỉnh → xã → khách sạn', () => {
  const result = validateTienNghiListQuery({
    th_ma: ' 33 ',
    xa_ma: '12091',
    ks_ma: 'KS0000001',
  });
  assert.equal(result.th_ma, '33');
  assert.equal(result.xa_ma, '12091');
  assert.equal(result.ks_ma, 'KS0000001');
});

test('tienNghi list: mã địa lý quá 10 ký tự ⇒ 422', () => {
  assert.throws(
    () => validateTienNghiListQuery({ xa_ma: '12345678901' }),
    (error) =>
      error.status === 422 &&
      error.code === 'VALIDATION_ERROR' &&
      error.errors.some((item) => item.field === 'xa_ma')
  );
});
