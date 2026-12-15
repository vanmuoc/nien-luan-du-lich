// src/shared/utils/khungGioChongNhau.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  phutTrongNgay,
  doanTrongNgay,
  chongNhau,
  timKhungGioChongNhau,
  gioNgan,
} = require('./khungGioChongNhau');

const kg = (ten, vao, ra, ma = ten) => ({
  kg_ma: ma,
  kg_ten: ten,
  kg_checkin: vao,
  kg_checkout: ra,
});

test('đổi giờ sang phút, sai định dạng ⇒ null', () => {
  assert.equal(phutTrongNgay('08:30'), 510);
  assert.equal(phutTrongNgay('08:30:00'), 510);
  assert.equal(phutTrongNgay('00:00'), 0);
  assert.equal(phutTrongNgay('23:59'), 1439);
  for (const value of [null, undefined, '', '  ', '24:00', '08:60', 'abc', '8h30', 123]) {
    assert.equal(phutTrongNgay(value), null, `phải là null: ${String(value)}`);
  }
});

test('khung trong ngày là một đoạn, khung qua đêm tách hai đoạn', () => {
  assert.deepEqual(doanTrongNgay('08:00', '12:00'), [[480, 720]]);
  assert.deepEqual(doanTrongNgay('18:00', '06:00'), [
    [1080, 1440],
    [0, 360],
  ]);
  assert.deepEqual(doanTrongNgay('08:00', '08:00'), [[0, 1440]]);
});

test('trùng hoàn toàn ⇒ chồng', () => {
  assert.equal(chongNhau(kg('Ca sáng', '08:00', '12:00'), kg('Ca sáng 2', '08:00', '12:00')), true);
});

test('chồng một phần ⇒ chồng', () => {
  assert.equal(chongNhau(kg('Ca sáng', '08:00', '12:00'), kg('Trưa', '11:00', '13:00')), true);
  assert.equal(chongNhau(kg('Trưa', '11:00', '13:00'), kg('Ca sáng', '08:00', '12:00')), true);
});

test('chạm mép (10:00 kết thúc = 10:00 bắt đầu) ⇒ KHÔNG chồng', () => {
  assert.equal(chongNhau(kg('A', '08:00', '10:00'), kg('B', '10:00', '12:00')), false);
  assert.equal(chongNhau(kg('B', '10:00', '12:00'), kg('A', '08:00', '10:00')), false);
});

test('tách rời trong ngày ⇒ KHÔNG chồng', () => {
  assert.equal(chongNhau(kg('Sáng', '08:00', '10:00'), kg('Chiều', '14:00', '16:00')), false);
});

test('khung qua đêm chồng phần sáng sớm ⇒ chồng', () => {
  assert.equal(chongNhau(kg('Qua đêm', '18:00', '06:00'), kg('Sớm', '05:00', '07:00')), true);
  assert.equal(chongNhau(kg('Sớm', '05:00', '07:00'), kg('Qua đêm', '18:00', '06:00')), true);
});

test('khung qua đêm chồng phần tối ⇒ chồng', () => {
  assert.equal(chongNhau(kg('Qua đêm', '18:00', '06:00'), kg('Tối', '21:00', '23:00')), true);
});

test('khung qua đêm KHÔNG chồng ban ngày ⇒ đúng', () => {
  assert.equal(chongNhau(kg('Qua đêm', '18:00', '06:00'), kg('Sáng', '08:00', '12:00')), false);
  assert.equal(chongNhau(kg('Qua đêm', '18:00', '06:00'), kg('Sáng', '06:00', '08:00')), false);
  assert.equal(chongNhau(kg('Qua đêm', '18:00', '06:00'), kg('Tối', '17:00', '18:00')), false);
});

test('hai khung qua đêm khác nhau', () => {
  assert.equal(chongNhau(kg('Qua đêm', '18:00', '06:00'), kg('Đêm muộn', '20:00', '04:00')), true);
  assert.equal(chongNhau(kg('Đêm 1', '18:00', '00:00'), kg('Đêm 2', '00:00', '06:00')), false);
});

test('khung 24 giờ (vào = ra) chồng với mọi khung', () => {
  assert.equal(chongNhau(kg('Cả ngày', '08:00', '08:00'), kg('Sáng', '05:00', '06:00')), true);
  assert.equal(chongNhau(kg('Sáng', '05:00', '06:00'), kg('Cả ngày', '00:00', '00:00')), true);
});

test('giờ sai ⇒ không kết luận chồng', () => {
  assert.equal(chongNhau(kg('Sai', '', '12:00'), kg('Sáng', '08:00', '10:00')), false);
  assert.equal(chongNhau(kg('Sai', '08:00', 'xx'), kg('Sáng', '08:00', '10:00')), false);
});

test('tìm khung giờ bị chồng: trả đúng mục đang có', () => {
  const danhSach = [
    kg('Ca sáng', '08:30:00', '10:30:00', 'KG00000001'),
    kg('Ca trưa', '11:00:00', '13:30:00', 'KG00000002'),
    kg('Qua đêm', '18:00:00', '06:00:00', 'KG00000003'),
  ];
  assert.equal(timKhungGioChongNhau(kg('Mới', '09:00', '10:00'), danhSach).kg_ma, 'KG00000001');
  assert.equal(timKhungGioChongNhau(kg('Mới', '12:00', '13:00'), danhSach).kg_ma, 'KG00000002');
  assert.equal(timKhungGioChongNhau(kg('Mới', '05:00', '07:00'), danhSach).kg_ma, 'KG00000003');
});

test('tìm khung giờ bị chồng: không chồng ⇒ null', () => {
  const danhSach = [
    kg('Ca sáng', '08:30:00', '10:30:00', 'KG00000001'),
    kg('Ca trưa', '11:00:00', '13:30:00', 'KG00000002'),
  ];
  assert.equal(timKhungGioChongNhau(kg('Mới', '10:30', '11:00'), danhSach), null);
  assert.equal(timKhungGioChongNhau(kg('Mới', '14:00', '16:00'), danhSach), null);
});

test('bỏ qua chính nó khi sửa (không tự báo chồng với bản cũ)', () => {
  const danhSach = [kg('Ca sáng', '08:30:00', '10:30:00', 'KG00000001')];
  const moi = kg('Ca sáng (sửa)', '08:30', '10:30');
  assert.equal(timKhungGioChongNhau(moi, danhSach).kg_ma, 'KG00000001');
  assert.equal(timKhungGioChongNhau(moi, danhSach, 'KG00000001'), null);
});

test('cắt giờ về HH:MM để ghép thông báo', () => {
  assert.equal(gioNgan('08:30:00'), '08:30');
  assert.equal(gioNgan('18:00'), '18:00');
  assert.equal(gioNgan(null), '');
});
