// src/shared/utils/mapLink.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeMapUrl } = require('./mapLink');

const GOOGLE_MAP =
  'https://www.google.com/maps/place/H%C6%B0ng+Y%C3%AAn,+Vi%E1%BB%87t+Nam/@20.6286634,106.277985,9z';

test('giữ nguyên link Google Maps hợp lệ', () => {
  assert.equal(normalizeMapUrl(GOOGLE_MAP), GOOGLE_MAP);
});

test('cắt khoảng trắng thừa hai đầu', () => {
  assert.equal(normalizeMapUrl(`  ${GOOGLE_MAP}  `), GOOGLE_MAP);
});

test('nhận cả http và https', () => {
  assert.equal(normalizeMapUrl('http://maps.example.com/x'), 'http://maps.example.com/x');
  assert.equal(normalizeMapUrl('https://maps.example.com/x'), 'https://maps.example.com/x');
});

test('rỗng/null/không phải chuỗi ⇒ null', () => {
  for (const value of [null, undefined, '', '   ', 123, {}, []]) {
    assert.equal(normalizeMapUrl(value), null);
  }
});

test('chặn scheme nguy hiểm và link tương đối', () => {
  for (const value of [
    'javascript:alert(1)',
    'data:text/html;base64,PHNjcmlwdD4=',
    'file:///C:/secret.txt',
    '/uploads/map.png',
    'www.google.com/maps',
    'google.com',
  ]) {
    assert.equal(normalizeMapUrl(value), null, `phải chặn: ${value}`);
  }
});
