// src/validators/san/duyetPhongValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { validateDuyetPhongListQuery } = require('./duyetPhongValidator');

test('duyetPhong list: mặc định không lọc, trang 1 / 20 dòng', () => {
  assert.deepEqual(validateDuyetPhongListQuery({}), {
    page: 1,
    pageSize: 20,
    limit: 20,
    offset: 0,
    q: null,
    status: null,
    th_ma: null,
    xa_ma: null,
    ks_ma: null,
  });
});

test('duyetPhong list: nhận bộ lọc tỉnh → xã → khách sạn', () => {
  const result = validateDuyetPhongListQuery({
    th_ma: ' 33 ',
    xa_ma: '12091',
    ks_ma: 'KS0000001',
  });
  assert.equal(result.th_ma, '33');
  assert.equal(result.xa_ma, '12091');
  assert.equal(result.ks_ma, 'KS0000001');
});

test('duyetPhong list: mã địa lý quá 10 ký tự ⇒ 422', () => {
  assert.throws(
    () => validateDuyetPhongListQuery({ th_ma: '12345678901' }),
    (error) =>
      error.status === 422 &&
      error.code === 'VALIDATION_ERROR' &&
      error.errors.some((item) => item.field === 'th_ma')
  );
});

test('duyetPhong list: từ khoá quá 50 ký tự ⇒ 422', () => {
  assert.throws(
    () => validateDuyetPhongListQuery({ q: 'a'.repeat(51) }),
    (error) => error.status === 422 && error.errors[0].field === 'q'
  );
});
