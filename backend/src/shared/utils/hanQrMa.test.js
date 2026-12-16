// src/shared/utils/hanQrMa.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { conHieuLuc } = require('./hanQrMa');

const MOC = new Date('2026-12-16T09:00:00Z').getTime();

test('conHieuLuc: chưa có hạn ⇒ còn hiệu lực (lần đọc sẽ chốt 15 phút)', () => {
  assert.equal(conHieuLuc(null, MOC), true);
  assert.equal(conHieuLuc(undefined, MOC), true);
  assert.equal(conHieuLuc('', MOC), true);
});

test('conHieuLuc: còn hạn / vừa hết hạn / quá hạn', () => {
  assert.equal(conHieuLuc('2026-12-16T09:15:00Z', MOC), true);
  assert.equal(conHieuLuc('2026-12-16T09:00:01Z', MOC), true);
  assert.equal(conHieuLuc('2026-12-16T09:00:00Z', MOC), false); // bằng mốc ⇒ hết
  assert.equal(conHieuLuc('2026-12-16T08:59:59Z', MOC), false);
});

test('conHieuLuc: nhận Date (pg trả cột timestamp) và chuỗi kiểu SQL', () => {
  assert.equal(conHieuLuc(new Date('2026-12-16T09:10:00Z'), MOC), true);
  assert.equal(conHieuLuc(new Date('2026-12-16T08:50:00Z'), MOC), false);

  // Chuỗi kiểu SQL không kèm múi giờ ⇒ hiểu theo giờ máy; so với mốc cùng giờ máy.
  const mocLocal = new Date(2026, 11, 16, 9, 0, 0);
  assert.equal(conHieuLuc('2026-12-16 09:10:00', mocLocal), true);
  assert.equal(conHieuLuc('2026-12-16 08:50:00', mocLocal), false);
});

test('conHieuLuc: dữ liệu không đọc được ⇒ không chặn', () => {
  assert.equal(conHieuLuc('khong-phai-ngay', MOC), true);
});
