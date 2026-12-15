// src/shared/utils/lichGiaCongKhai.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { buildLichGia, dsNgay, chonGia, giaThapNhat } = require('./lichGiaCongKhai');

const KHUNG_GIO = [{ kg_ma: 'KG1' }, { kg_ma: 'KG2' }];

test('dsNgay: 14 ngày liên tiếp, qua tháng và qua năm đúng lịch địa phương', () => {
  assert.deepEqual(dsNgay('2026-12-28', 5), [
    '2026-12-28',
    '2026-12-29',
    '2026-12-30',
    '2026-12-31',
    '2027-01-01',
  ]);
});

test('chonGia: dòng giá phủ đúng ngày, kể cả dòng mở (không có ngày kết thúc)', () => {
  const rows = [
    { gp_id: 1, kg_ma: 'KG1', gp_giathue: '799000.00', ngay_bat_dau: '2026-12-14', ngay_ket_thuc: '2026-12-17' },
    { gp_id: 2, kg_ma: 'KG1', gp_giathue: '5000000.00', ngay_bat_dau: '2026-12-18', ngay_ket_thuc: null },
  ];
  assert.equal(chonGia(rows, 'KG1', '2026-12-16'), 799000);
  assert.equal(chonGia(rows, 'KG1', '2026-12-18'), 5000000);
  assert.equal(chonGia(rows, 'KG1', '2027-06-30'), 5000000);
  assert.equal(chonGia(rows, 'KG1', '2026-12-13'), null);
  assert.equal(chonGia(rows, 'KG2', '2026-12-16'), null);
});

test('chonGia: nhiều dòng cùng phủ ⇒ chọn ngày bắt đầu lớn nhất, hoà thì gp_id lớn nhất', () => {
  const rows = [
    { gp_id: 9, kg_ma: 'KG1', gp_giathue: '100.00', ngay_bat_dau: '2026-12-01', ngay_ket_thuc: null },
    { gp_id: 5, kg_ma: 'KG1', gp_giathue: '200.00', ngay_bat_dau: '2026-12-10', ngay_ket_thuc: null },
    { gp_id: 7, kg_ma: 'KG1', gp_giathue: '300.00', ngay_bat_dau: '2026-12-10', ngay_ket_thuc: null },
  ];
  assert.equal(chonGia(rows, 'KG1', '2026-12-15'), 300);
});

test('chonGia: dòng giá không có ngày bắt đầu được coi là phủ từ trước', () => {
  const rows = [{ gp_id: 1, kg_ma: 'KG1', gp_giathue: '150000.00', ngay_bat_dau: null, ngay_ket_thuc: null }];
  assert.equal(chonGia(rows, 'KG1', '2026-12-15'), 150000);
});

test('buildLichGia: đúng số ngày × số khung giờ, ngày dạng YYYY-MM-DD', () => {
  const rows = [
    { gp_id: 1, kg_ma: 'KG1', gp_giathue: '500000.00', ngay_bat_dau: '2026-12-15', ngay_ket_thuc: null },
  ];
  const lich = buildLichGia({ tuNgay: '2026-12-15', soNgay: 3, khungGio: KHUNG_GIO, giaRows: rows });

  assert.equal(lich.length, 3);
  assert.deepEqual(lich.map((item) => item.ngay), ['2026-12-15', '2026-12-16', '2026-12-17']);
  assert.deepEqual(lich[0], {
    ngay: '2026-12-15',
    mucGia: [
      { kg_ma: 'KG1', gia: 500000 },
      { kg_ma: 'KG2', gia: null },
    ],
  });
});

test('buildLichGia: không có khung giờ ⇒ mỗi ngày có mucGia rỗng (giao diện hiện "chưa có giá")', () => {
  const lich = buildLichGia({ tuNgay: '2026-12-15', soNgay: 2, khungGio: [], giaRows: [] });
  assert.deepEqual(lich, [
    { ngay: '2026-12-15', mucGia: [] },
    { ngay: '2026-12-16', mucGia: [] },
  ]);
});

test('giaThapNhat: lấy giá nhỏ nhất trong ngày, bỏ qua null', () => {
  assert.equal(
    giaThapNhat({ mucGia: [{ gia: 799000 }, { gia: null }, { gia: 500000 }] }),
    500000
  );
  assert.equal(giaThapNhat({ mucGia: [{ gia: null }] }), null);
  assert.equal(giaThapNhat(undefined), null);
});
