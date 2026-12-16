// src/shared/utils/vietqr.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  chuanHoaNoiDung,
  timMaThanhToan,
  timMaPhieuThu,
  timMaDon,
  buildQrUrl,
} = require('./vietqr');

test('chuanHoaNoiDung: bỏ dấu, viết hoa, gộp khoảng trắng', () => {
  assert.equal(chuanHoaNoiDung('  tt00000001   hd00000001 '), 'TT00000001 HD00000001');
  assert.equal(chuanHoaNoiDung('Chuyển khoản Đỗ Văn A'), 'CHUYEN KHOAN DO VAN A');
  assert.equal(chuanHoaNoiDung(null), '');
  assert.equal(chuanHoaNoiDung('A'.repeat(120)).length, 94);
});

test('timMaThanhToan: đọc mã khi ngân hàng chèn khoảng trắng hoặc chữ thường', () => {
  assert.equal(timMaThanhToan('TT00000001 HD00000001'), 'TT00000001');
  assert.equal(timMaThanhToan('tt 00000001'), 'TT00000001');
  assert.equal(timMaThanhToan('MBVCB.123.TT00000001.HD00000001'), 'TT00000001');
  // Mã của hệ thống luôn 8 số; ngân hàng cắt số 0 đầu ⇒ bù lại cho đủ 8.
  assert.equal(timMaThanhToan(null, 'TT1234567'), 'TT01234567');
  assert.equal(timMaThanhToan('HD00000001'), null);
  assert.equal(timMaThanhToan('TT000000011'), null); // 9 số ⇒ không phải mã của mình
});

test('timMaDon: đọc mã đơn trong nội dung', () => {
  assert.equal(timMaDon('TT00000001 HD00000001'), 'HD00000001');
  assert.equal(timMaDon('hd 00000001'), 'HD00000001');
  assert.equal(timMaDon('TT00000001'), null);
});

test('timMaPhieuThu: đọc mã phiếu thu phí sàn trong nội dung chuyển khoản', () => {
  assert.equal(timMaPhieuThu('PT00000001 KS00000002'), 'PT00000001');
  assert.equal(timMaPhieuThu('pt 00000001'), 'PT00000001');
  assert.equal(timMaPhieuThu('MBVCB.123.PT00000001.KS00000002'), 'PT00000001');
  // Ngân hàng cắt số 0 đầu ⇒ bù lại cho đủ 8.
  assert.equal(timMaPhieuThu(null, 'PT1234567'), 'PT01234567');
  // Mã thanh toán của khách (TT) không được hiểu thành phiếu thu.
  assert.equal(timMaPhieuThu('TT00000001 HD00000001'), null);
  assert.equal(timMaPhieuThu('PT000000011'), null); // 9 số
  assert.equal(timMaPhieuThu(''), null);
});

test('buildQrUrl: dựng link ảnh đúng tham số', () => {
  const url = buildQrUrl({
    bankBin: '970436',
    accountNumber: '0123456789',
    amount: 1428900.4,
    addInfo: 'TT00000001 HD00000001',
    accountName: 'Đỗ Văn A',
  });

  assert.ok(url.startsWith('https://img.vietqr.io/image/970436-0123456789-compact.png?'));
  const params = new URL(url).searchParams;
  assert.equal(params.get('amount'), '1428900');
  assert.equal(params.get('addInfo'), 'TT00000001 HD00000001');
  assert.equal(params.get('accountName'), 'DO VAN A');
});

test('buildQrUrl: thiếu BIN / số tiền không hợp lệ thì trả null', () => {
  assert.equal(buildQrUrl({ accountNumber: '0123456789', amount: 1000 }), null);
  assert.equal(buildQrUrl({ bankBin: '12345', accountNumber: '0123456789', amount: 1000 }), null);
  assert.equal(buildQrUrl({ bankBin: '970436', accountNumber: '0123456789', amount: 0 }), null);
  assert.equal(buildQrUrl({ bankBin: '970436', accountNumber: '', amount: 1000 }), null);
});
