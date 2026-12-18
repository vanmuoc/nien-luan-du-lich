// src/shared/utils/tonPhong.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  tranPhong,
  tranBanThucTe,
  conLaiPhong,
  trangThaiNhan,
  phutQuaGio,
  TRAN_MAC_DINH,
} = require('./tonPhong');
const { TRANG_THAI_NHAN } = require('../constants/traCuuPhong');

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

test('trangThaiNhan: đã trả > đang ở > quá giờ > chờ nhận', () => {
  const bayGio = new Date('2026-12-18T15:00:00');
  const daTra = { checkinLuc: '2026-12-18 14:00:00', checkoutLuc: '2026-12-18 14:30:00' };

  assert.equal(trangThaiNhan(daTra, bayGio), TRANG_THAI_NHAN.DA_TRA);
  // Đã trả luôn thắng kể cả khi đã quá giờ trả dự kiến.
  assert.equal(
    trangThaiNhan({ ...daTra, batDau: '2026-12-18 10:00:00' }, bayGio),
    TRANG_THAI_NHAN.DA_TRA
  );

  assert.equal(
    trangThaiNhan({ checkinLuc: '2026-12-18 14:00:00' }, bayGio),
    TRANG_THAI_NHAN.DANG_O
  );
  // Đang ở không bị coi là quá giờ dù giờ vào đã lâu.
  assert.equal(
    trangThaiNhan(
      { checkinLuc: '2026-12-18 10:00:00', batDau: '2026-12-18 08:00:00' },
      bayGio
    ),
    TRANG_THAI_NHAN.DANG_O
  );

  // Quá 30 phút sau giờ vào ⇒ QUA_GIO; đúng mốc 30 phút vẫn CHUA_NHAN.
  assert.equal(
    trangThaiNhan({ batDau: '2026-12-18 14:00:00' }, bayGio),
    TRANG_THAI_NHAN.QUA_GIO
  );
  assert.equal(
    trangThaiNhan({ batDau: '2026-12-18 14:30:00' }, bayGio),
    TRANG_THAI_NHAN.CHUA_NHAN
  );

  assert.equal(trangThaiNhan({}, bayGio), TRANG_THAI_NHAN.CHUA_NHAN);
  assert.equal(trangThaiNhan(), TRANG_THAI_NHAN.CHUA_NHAN);
});

test('phutQuaGio: số phút sau ngưỡng 30, không âm', () => {
  const bayGio = new Date('2026-12-18T15:00:00');

  assert.equal(phutQuaGio('2026-12-18 14:00:00', bayGio), 30);
  assert.equal(phutQuaGio('2026-12-18 14:25:00', bayGio), 5);
  assert.equal(phutQuaGio('2026-12-18 14:30:00', bayGio), 0);
  assert.equal(phutQuaGio('2026-12-18 15:10:00', bayGio), 0);
  assert.equal(phutQuaGio(null, bayGio), 0);
});
