// src/validators/khachsan/thongBaoKSValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateThongBaoKSId,
  validateThongBaoKSListQuery,
} = require('./thongBaoKSValidator');

test('thongBao khách sạn: mặc định lọc tất cả, trang 1 / 20 dòng', () => {
  assert.deepEqual(validateThongBaoKSListQuery({}), {
    page: 1,
    pageSize: 20,
    limit: 20,
    offset: 0,
    q: null,
    trangThai: 'all',
  });
});

test('thongBao khách sạn: nhận bộ lọc chưa đọc + từ khoá', () => {
  const result = validateThongBaoKSListQuery({ trangThai: 'unread', q: '  duyệt  ' });
  assert.equal(result.trangThai, 'unread');
  assert.equal(result.q, 'duyệt');
});

test('thongBao khách sạn: trạng thái lạ ⇒ 422', () => {
  assert.throws(
    () => validateThongBaoKSListQuery({ trangThai: 'pending' }),
    (error) =>
      error.status === 422 &&
      error.code === 'VALIDATION_ERROR' &&
      error.errors.some((item) => item.field === 'trangThai')
  );
});

test('thongBao khách sạn: từ khoá quá 50 ký tự ⇒ 422', () => {
  assert.throws(
    () => validateThongBaoKSListQuery({ q: 'a'.repeat(51) }),
    (error) => error.status === 422 && error.errors[0].field === 'q'
  );
});

test('thongBao khách sạn id: thiếu mã ⇒ 422', () => {
  assert.throws(
    () => validateThongBaoKSId(''),
    (error) => error.status === 422 && error.errors[0].field === 'id'
  );
});
