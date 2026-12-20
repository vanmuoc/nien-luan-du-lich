// src/shared/utils/tonPhong.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  tranPhong,
  tranBanThucTe,
  conLaiPhong,
  trangThaiO,
  trangThaiNhan,
  phutQuaGio,
  TRAN_MAC_DINH,
} = require('./tonPhong');
const { TRANG_THAI_NHAN, TRANG_THAI_O } = require('../constants/traCuuPhong');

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

test('tranBanThucTe: biết tổng phòng vật lý ⇒ tất cả vô hiệu thì trần 0', () => {
  // Có 5 phòng vật lý, cả 5 đang vô hiệu ⇒ không còn suất nào (VH-05).
  assert.equal(tranBanThucTe(5, 0, 5), 0);
  assert.equal(tranBanThucTe(11, 0, 11), 0);
  // Còn 3 phòng mở bán ⇒ kẹp theo 3.
  assert.equal(tranBanThucTe(11, 3, 11), 3);
  // Trần khai thấp hơn số mở bán ⇒ giữ trần khai.
  assert.equal(tranBanThucTe(2, 3, 11), 2);
  // Chưa xác định số phòng vật lý (dữ liệu cũ) ⇒ giữ trần khai dù mở bán 0.
  assert.equal(tranBanThucTe(11, 0, 0), 11);
  assert.equal(tranBanThucTe(11, 0, null), 11);
});

test('trangThaiO: vô hiệu đứng sau ô có đơn, trước chưa duyệt (VH-05)', () => {
  const goc = { tran: 3, soPhongVatLy: 3, soPhongMoBan: 3 };

  assert.equal(trangThaiO({ ...goc, voHieu: true }), TRANG_THAI_O.VO_HIEU);
  // Có đơn vẫn thắng: ô đang bán không bị đổi nhãn vô hiệu.
  assert.equal(
    trangThaiO({ ...goc, voHieu: true, coDon: true, daThanhToan: true }),
    TRANG_THAI_O.DA_BAN
  );
  assert.equal(trangThaiO({ ...goc, voHieu: true, coDon: true }), TRANG_THAI_O.GIU_CHO);
  // Vô hiệu thắng "chưa duyệt" và "không có giá".
  assert.equal(trangThaiO({ ...goc, voHieu: true, daDuyet: false }), TRANG_THAI_O.VO_HIEU);
  assert.equal(trangThaiO({ ...goc, voHieu: true, tran: null }), TRANG_THAI_O.VO_HIEU);
});

test('trangThaiO: lỗi cấu hình so với tổng phòng vật lý, không so số mở bán', () => {
  // 11 suất, 11 phòng vật lý nhưng chỉ 2 phòng mở bán ⇒ không phải lỗi cấu hình.
  assert.equal(
    trangThaiO({ tran: 11, soPhongVatLy: 11, soPhongMoBan: 2 }),
    TRANG_THAI_O.TRONG
  );
  // 11 suất nhưng nhóm chỉ có 9 phòng vật lý ⇒ lỗi cấu hình.
  assert.equal(
    trangThaiO({ tran: 11, soPhongVatLy: 9, soPhongMoBan: 9 }),
    TRANG_THAI_O.LOI_CAU_HINH
  );
  // Tất cả phòng vật lý vô hiệu ⇒ không bán được.
  assert.equal(
    trangThaiO({ tran: 3, soPhongVatLy: 3, soPhongMoBan: 0 }),
    TRANG_THAI_O.KHONG_BAN
  );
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
