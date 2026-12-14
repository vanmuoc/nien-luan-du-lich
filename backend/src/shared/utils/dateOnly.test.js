// src/shared/utils/dateOnly.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { formatDateOnly, previousDateOnly, nextDateOnly } = require('./dateOnly');

test('formatDateOnly: giữ nguyên chuỗi ngày đúng dạng', () => {
  assert.equal(formatDateOnly('2026-03-01'), '2026-03-01');
});

test('formatDateOnly: cắt phần giờ của chuỗi ISO', () => {
  assert.equal(formatDateOnly('2026-03-01T23:30:00.000Z'), '2026-03-01');
});

test('formatDateOnly: dùng giờ địa phương, không lệch ngày', () => {
  // 2026-01-01 00:30 giờ địa phương ⇒ vẫn là 01/01 (toISOString có thể ra 31/12)
  assert.equal(formatDateOnly(new Date(2026, 0, 1, 0, 30)), '2026-01-01');
});

test('previousDateOnly: lùi qua đầu tháng', () => {
  assert.equal(previousDateOnly('2026-03-01'), '2026-02-28');
});

test('previousDateOnly: lùi qua đầu năm', () => {
  assert.equal(previousDateOnly('2026-01-01'), '2025-12-31');
});

test('nextDateOnly: tiến qua cuối tháng', () => {
  assert.equal(nextDateOnly('2026-02-28'), '2026-03-01');
});

test('nextDateOnly: tiến qua cuối năm', () => {
  assert.equal(nextDateOnly('2026-12-31'), '2027-01-01');
});
