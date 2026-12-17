// src/shared/utils/tonPhong.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { tranPhong, tranBanThucTe, conLaiPhong, TRAN_MAC_DINH } = require('./tonPhong');

test('tranPhong: thiếu so_luong ⇒ trần 1 (dữ liệu cũ)', () => {
  assert.equal(TRAN_MAC_DINH, 1);
  assert.equal(tranPhong(null), 1);
  assert.equal(tranPhong(undefined), 1);
  assert.equal(tranPhong(''), 1);
  assert.equal(tranPhong('không phải số'), 1);
});

test('tranPhong: số nguyên không âm, 0 là không bán được', () => {
  assert.equal(tranPhong(6), 6);
  assert.equal(tranPhong('5'), 5);
  assert.equal(tranPhong(0), 0);
  assert.equal(tranPhong(-3), 0);
  assert.equal(tranPhong(2.9), 2);
});

test('conLaiPhong: trần - đã bán, kẹp 0; thiếu tồn ⇒ còn đủ trần', () => {
  assert.equal(conLaiPhong({ tran: 5 }), 5);
  assert.equal(conLaiPhong({ tran: 5, daBan: 0 }), 5);
  assert.equal(conLaiPhong({ tran: 5, daBan: 2 }), 3);
  assert.equal(conLaiPhong({ tran: 5, daBan: 5 }), 0);
  assert.equal(conLaiPhong({ tran: 5, daBan: 9 }), 0);
  assert.equal(conLaiPhong({ tran: 1, daBan: '1' }), 0);
});

test('tranBanThucTe: kẹp trần khai theo số phòng vật lý', () => {
  // Khai 11 suất nhưng nhóm chỉ có 10 phòng vật lý ⇒ bán tối đa 10.
  assert.equal(tranBanThucTe(11, 10), 10);
  // Khai thấp hơn số phòng vật lý ⇒ giữ trần khai.
  assert.equal(tranBanThucTe(6, 10), 6);
  // Bằng nhau ⇒ giữ nguyên.
  assert.equal(tranBanThucTe(9, 9), 9);
  // Không xác định được phòng vật lý ⇒ giữ trần khai (không khoá oan).
  assert.equal(tranBanThucTe(11, 0), 11);
  assert.equal(tranBanThucTe(11, null), 11);
  assert.equal(tranBanThucTe(11, undefined), 11);
  // Trần khai thiếu ⇒ 1 (như `tranPhong`) rồi mới kẹp.
  assert.equal(tranBanThucTe(null, 10), 1);
  assert.equal(tranBanThucTe(0, 10), 0);
  assert.equal(tranBanThucTe('7', '3'), 3);
});
