// src/shared/utils/ngayDichVu.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { tapNgayDichVuHopLe, ngayDichVuKhongHopLe } = require('./ngayDichVu');

test('tapNgayDichVuHopLe: chưa chọn phòng ⇒ không ngày nào hợp lệ', () => {
  assert.equal(tapNgayDichVuHopLe({ phong: [] }).size, 0);
  assert.equal(tapNgayDichVuHopLe().size, 0);
});

test('tapNgayDichVuHopLe: chỉ mở đúng những ngày có ô phòng', () => {
  const tap = tapNgayDichVuHopLe({
    phong: [
      { ngay: '2026-12-18', kg_ma: 'KG_SANG' },
      { ngay: '2026-12-20', kg_ma: 'KG_TRUA' },
    ],
  });
  assert.deepEqual([...tap].sort(), ['2026-12-18', '2026-12-20']);
});

test('tapNgayDichVuHopLe: nhiều dòng cùng ngày chỉ tính một lần', () => {
  const tap = tapNgayDichVuHopLe({
    phong: [
      { ngay: '2026-12-18', kg_ma: 'KG_SANG' },
      { ngay: '2026-12-18', kg_ma: 'KG_TRUA' },
    ],
  });
  assert.equal(tap.size, 1);
});

test('tapNgayDichVuHopLe: khung qua đêm KHÔNG mở thêm ngày kế tiếp', () => {
  const tap = tapNgayDichVuHopLe({
    phong: [{ ngay: '2026-12-31', kg_ma: 'KG_DEM' }],
  });
  assert.deepEqual([...tap], ['2026-12-31']);
});

test('ngayDichVuKhongHopLe: báo đúng dòng sai, bỏ qua dòng hợp lệ', () => {
  const loi = ngayDichVuKhongHopLe({
    phong: [{ ngay: '2026-12-18', kg_ma: 'KG_SANG' }],
    dichVu: [
      { ngay: '2026-12-18' },
      { ngay: '2026-12-19' },
      { ngay: '2026-12-20' },
    ],
  });
  assert.deepEqual(loi, [
    { index: 1, ngay: '2026-12-19' },
    { index: 2, ngay: '2026-12-20' },
  ]);
});

test('ngayDichVuKhongHopLe: đơn qua đêm chỉ nhận dịch vụ của ngày nhận phòng', () => {
  const phong = [{ ngay: '2026-12-18', kg_ma: 'KG_DEM' }];

  assert.deepEqual(
    ngayDichVuKhongHopLe({ phong, dichVu: [{ ngay: '2026-12-18' }] }),
    []
  );

  // Ngày trả phòng (19/12) là **ngày khác** ⇒ không mua được dịch vụ.
  assert.deepEqual(
    ngayDichVuKhongHopLe({ phong, dichVu: [{ ngay: '2026-12-19' }] }),
    [{ index: 0, ngay: '2026-12-19' }]
  );
});

test('ngayDichVuKhongHopLe: chưa chọn phòng ⇒ mọi dòng dịch vụ đều sai', () => {
  const loi = ngayDichVuKhongHopLe({
    phong: [],
    dichVu: [{ ngay: '2026-12-18' }],
  });
  assert.deepEqual(loi, [{ index: 0, ngay: '2026-12-18' }]);
});
