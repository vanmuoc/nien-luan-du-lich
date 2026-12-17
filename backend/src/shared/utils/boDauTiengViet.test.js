// src/shared/utils/boDauTiengViet.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { boDauTiengViet } = require('./boDauTiengViet');

test('bỏ dấu: nguyên âm có dấu về chữ thường không dấu', () => {
  assert.equal(boDauTiengViet('Khánh Hòa'), 'khanh hoa');
  assert.equal(boDauTiengViet('Đà Nẵng'), 'da nang');
  assert.equal(boDauTiengViet('VŨNG TÀU'), 'vung tau');
});

test('bỏ dấu: đ/Đ thay riêng vì NFD không tách được', () => {
  assert.equal(boDauTiengViet('Đắk Lắk'), 'dak lak');
  assert.equal(boDauTiengViet('đường'), 'duong');
});

test('bỏ dấu: gộp khoảng trắng và trim', () => {
  assert.equal(boDauTiengViet('  Nha   Trang  '), 'nha trang');
});

test('bỏ dấu: chữ đã không dấu giữ nguyên nội dung', () => {
  assert.equal(boDauTiengViet('Vinpearl Beachfront'), 'vinpearl beachfront');
});

test('bỏ dấu: null/undefined/chuỗi rỗng ⇒ chuỗi rỗng', () => {
  assert.equal(boDauTiengViet(null), '');
  assert.equal(boDauTiengViet(undefined), '');
  assert.equal(boDauTiengViet('   '), '');
});
