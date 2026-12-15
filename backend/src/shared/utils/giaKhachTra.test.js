// src/shared/utils/giaKhachTra.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { giaKhachTra } = require('./giaKhachTra');

test('giá khách trả: cộng đúng % phí sàn, giữ tới đồng', () => {
  assert.equal(giaKhachTra(500000, 10), 550000);
  assert.equal(giaKhachTra(650000, 10), 715000);
  assert.equal(giaKhachTra(799000, 10), 878900);
  assert.equal(giaKhachTra(250000, 10), 275000);
});

test('giá khách trả: phí lẻ (12,5%) không bị lệch số thực', () => {
  assert.equal(giaKhachTra(500000, 12.5), 562500);
  assert.equal(giaKhachTra(750500, 12.5), 844313); // 844.312,5 ⇒ 844.313 (đồng)
  assert.equal(giaKhachTra(799000, 12.5), 898875);
});

test('giá khách trả: không làm tròn lên nghìn', () => {
  assert.equal(giaKhachTra(750500, 10), 825550);
  assert.equal(giaKhachTra(1001, 10), 1101); // 1.101,1 ⇒ 1.101
});

test('giá khách trả: phí 0 / thiếu / âm ⇒ giữ nguyên giá khách sạn nhận', () => {
  assert.equal(giaKhachTra(500000, 0), 500000);
  assert.equal(giaKhachTra(500000, null), 500000);
  assert.equal(giaKhachTra(500000, undefined), 500000);
  assert.equal(giaKhachTra(500000, -5), 500000);
  assert.equal(giaKhachTra(500000, 'khong-phai-so'), 500000);
});

test('giá khách trả: không có giá ⇒ null; nhận chuỗi numeric của PostgreSQL', () => {
  assert.equal(giaKhachTra(null, 10), null);
  assert.equal(giaKhachTra(undefined, 10), null);
  assert.equal(giaKhachTra('', 10), null);
  assert.equal(giaKhachTra('abc', 10), null);
  assert.equal(giaKhachTra('799000.00', '10.00'), 878900);
});

test('giá khách trả: phí 100% nhân đôi giá (dữ liệu cũ từng cấu hình vậy)', () => {
  assert.equal(giaKhachTra(799000, 100), 1598000);
  assert.equal(giaKhachTra(500000, 100), 1000000);
});

test('giá khách trả: giá 0 vẫn là 0, không thành null', () => {
  assert.equal(giaKhachTra(0, 10), 0);
});
