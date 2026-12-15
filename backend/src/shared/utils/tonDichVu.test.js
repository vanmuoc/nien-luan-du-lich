// src/shared/utils/tonDichVu.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { buildTonTheoNgay, gomTonTheoDichVu } = require('./tonDichVu');

const NGAY = ['2026-12-15', '2026-12-16', '2026-12-17'];

test('tồn: không có dòng nào ⇒ mọi ngày còn đủ trần', () => {
  const ton = buildTonTheoNgay({ cap: 200, ngayList: NGAY });
  assert.equal(ton.length, 3);
  assert.deepEqual(ton[0], { ngay: '2026-12-15', toi_da: 200, da_dung: 0, con_lai: 200 });
  assert.equal(ton[2].con_lai, 200);
});

test('tồn: có dòng ⇒ trừ đúng ngày, đã dùng = trần - còn lại', () => {
  const ton = buildTonTheoNgay({
    cap: 200,
    ngayList: NGAY,
    conLaiTheoNgay: new Map([['2026-12-16', 3]]),
  });
  assert.equal(ton[0].con_lai, 200);
  assert.deepEqual(ton[1], { ngay: '2026-12-16', toi_da: 200, da_dung: 197, con_lai: 3 });
  assert.equal(ton[2].con_lai, 200);
});

test('tồn: dòng 0 ⇒ hết chỗ', () => {
  const ton = buildTonTheoNgay({
    cap: 5,
    ngayList: ['2026-12-15'],
    conLaiTheoNgay: new Map([['2026-12-15', 0]]),
  });
  assert.deepEqual(ton[0], { ngay: '2026-12-15', toi_da: 5, da_dung: 5, con_lai: 0 });
});

test('tồn: dòng lớn hơn trần ⇒ kẹp về trần (khách sạn giảm trần)', () => {
  const ton = buildTonTheoNgay({
    cap: 10,
    ngayList: ['2026-12-15'],
    conLaiTheoNgay: new Map([['2026-12-15', 99]]),
  });
  assert.equal(ton[0].con_lai, 10);
  assert.equal(ton[0].da_dung, 0);
});

test('tồn: dòng âm hoặc chữ ⇒ kẹp 0, không trả số âm', () => {
  const am = buildTonTheoNgay({
    cap: 10,
    ngayList: ['2026-12-15'],
    conLaiTheoNgay: new Map([['2026-12-15', -4]]),
  });
  assert.equal(am[0].con_lai, 0);

  const chu = buildTonTheoNgay({
    cap: 10,
    ngayList: ['2026-12-15'],
    conLaiTheoNgay: new Map([['2026-12-15', 'abc']]),
  });
  assert.equal(chu[0].con_lai, 0);
});

test('tồn: trần 0 (dữ liệu cũ) ⇒ không giới hạn, con_lai null', () => {
  const ton = buildTonTheoNgay({
    cap: 0,
    ngayList: NGAY,
    conLaiTheoNgay: new Map([['2026-12-16', 0]]),
  });
  assert.deepEqual(ton[0], { ngay: '2026-12-15', toi_da: 0, da_dung: 0, con_lai: null });
  assert.equal(ton[1].con_lai, null);
});

test('tồn: trần dữ liệu bẩn ⇒ coi như không giới hạn', () => {
  const ton = buildTonTheoNgay({ cap: 'abc', ngayList: ['2026-12-15'] });
  assert.equal(ton[0].con_lai, null);
});

test('tồn: chỉ trả đúng các ngày trong ngayList (không lọt ngày ngoài cửa sổ)', () => {
  const ton = buildTonTheoNgay({
    cap: 10,
    ngayList: ['2026-12-16'],
    conLaiTheoNgay: new Map([
      ['2026-12-15', 1],
      ['2026-12-16', 2],
    ]),
  });
  assert.equal(ton.length, 1);
  assert.equal(ton[0].ngay, '2026-12-16');
  assert.equal(ton[0].con_lai, 2);
});

test('gom tồn: một Map cho mỗi dịch vụ, bỏ dòng thiếu mã/ngày', () => {
  const map = gomTonTheoDichVu([
    { dvks_ma: 'DVS1', ngay: '2026-12-15', con_lai: '3' },
    { dvks_ma: 'DVS1', ngay: '2026-12-16', con_lai: 0 },
    { dvks_ma: 'DVS2', ngay: '2026-12-15', con_lai: 7 },
    { dvks_ma: null, ngay: '2026-12-15', con_lai: 1 },
    { dvks_ma: 'DVS2', ngay: null, con_lai: 1 },
  ]);
  assert.equal(map.size, 2);
  assert.equal(map.get('DVS1').get('2026-12-15'), 3);
  assert.equal(map.get('DVS1').get('2026-12-16'), 0);
  assert.equal(map.get('DVS2').get('2026-12-15'), 7);
});

test('gom tồn: danh sách rỗng ⇒ Map rỗng', () => {
  assert.equal(gomTonTheoDichVu([]).size, 0);
  assert.equal(gomTonTheoDichVu().size, 0);
});
