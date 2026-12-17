// src/shared/utils/ngayDichVu.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  laKhungQuaDem,
  tapNgayDichVuHopLe,
  ngayDichVuKhongHopLe,
} = require('./ngayDichVu');

const KHUNG = new Map([
  ['KG_SANG', { kg_ma: 'KG_SANG', kg_checkin: '06:30:00', kg_checkout: '08:30:00' }],
  ['KG_TRUA', { kg_ma: 'KG_TRUA', kg_checkin: '11:30:00', kg_checkout: '13:30:00' }],
  ['KG_DEM', { kg_ma: 'KG_DEM', kg_checkin: '18:00:00', kg_checkout: '06:00:00' }],
  ['KG_24H', { kg_ma: 'KG_24H', kg_checkin: '08:00:00', kg_checkout: '08:00:00' }],
  ['KG_HONG', { kg_ma: 'KG_HONG', kg_checkin: null, kg_checkout: null }],
]);

test('laKhungQuaDem: giờ trả <= giờ nhận là qua đêm', () => {
  assert.equal(laKhungQuaDem(KHUNG.get('KG_SANG')), false);
  assert.equal(laKhungQuaDem(KHUNG.get('KG_DEM')), true);
  // Bằng nhau = thuê trọn 24 giờ ⇒ kéo sang hôm sau.
  assert.equal(laKhungQuaDem(KHUNG.get('KG_24H')), true);
  // Thiếu giờ ⇒ không kết luận.
  assert.equal(laKhungQuaDem(KHUNG.get('KG_HONG')), false);
  assert.equal(laKhungQuaDem(null), false);
});

test('tapNgayDichVuHopLe: chưa chọn phòng ⇒ không ngày nào hợp lệ', () => {
  assert.equal(tapNgayDichVuHopLe({ phong: [], khungGioTheoMa: KHUNG }).size, 0);
});

test('tapNgayDichVuHopLe: khung trong ngày chỉ mở đúng ngày đó', () => {
  const tap = tapNgayDichVuHopLe({
    phong: [{ ngay: '2026-12-18', kg_ma: 'KG_SANG' }],
    khungGioTheoMa: KHUNG,
  });
  assert.deepEqual([...tap], ['2026-12-18']);
});

test('tapNgayDichVuHopLe: khung qua đêm mở thêm ngày trả phòng D+1', () => {
  const tap = tapNgayDichVuHopLe({
    phong: [{ ngay: '2026-12-31', kg_ma: 'KG_DEM' }],
    khungGioTheoMa: KHUNG,
  });
  // Qua năm vẫn phải ra đúng 01/01.
  assert.deepEqual([...tap].sort(), ['2026-12-31', '2027-01-01']);
});

test('tapNgayDichVuHopLe: nhiều dòng cùng ngày chỉ tính một lần', () => {
  const tap = tapNgayDichVuHopLe({
    phong: [
      { ngay: '2026-12-18', kg_ma: 'KG_SANG' },
      { ngay: '2026-12-18', kg_ma: 'KG_TRUA' },
    ],
    khungGioTheoMa: KHUNG,
  });
  assert.equal(tap.size, 1);
});

test('tapNgayDichVuHopLe: khung không tìm thấy ⇒ không mở D+1', () => {
  const tap = tapNgayDichVuHopLe({
    phong: [{ ngay: '2026-12-18', kg_ma: 'KG_LA' }],
    khungGioTheoMa: KHUNG,
  });
  assert.deepEqual([...tap], ['2026-12-18']);
});

test('ngayDichVuKhongHopLe: báo đúng dòng sai, bỏ qua dòng hợp lệ', () => {
  const loi = ngayDichVuKhongHopLe({
    phong: [{ ngay: '2026-12-18', kg_ma: 'KG_SANG' }],
    dichVu: [
      { ngay: '2026-12-18' },
      { ngay: '2026-12-19' },
      { ngay: '2026-12-20' },
    ],
    khungGioTheoMa: KHUNG,
  });
  assert.deepEqual(loi, [
    { index: 1, ngay: '2026-12-19' },
    { index: 2, ngay: '2026-12-20' },
  ]);
});

test('ngayDichVuKhongHopLe: khách sạn qua đêm cho phép dịch vụ sáng hôm sau', () => {
  const phong = [{ ngay: '2026-12-18', kg_ma: 'KG_DEM' }];
  const dichVu = [{ ngay: '2026-12-18' }, { ngay: '2026-12-19' }];

  assert.deepEqual(ngayDichVuKhongHopLe({ phong, dichVu, khungGioTheoMa: KHUNG }), []);

  // Nhưng ngày 20/12 thì vẫn sai.
  assert.deepEqual(
    ngayDichVuKhongHopLe({
      phong,
      dichVu: [{ ngay: '2026-12-20' }],
      khungGioTheoMa: KHUNG,
    }),
    [{ index: 0, ngay: '2026-12-20' }]
  );
});

test('ngayDichVuKhongHopLe: chưa chọn phòng ⇒ mọi dòng dịch vụ đều sai', () => {
  const loi = ngayDichVuKhongHopLe({
    phong: [],
    dichVu: [{ ngay: '2026-12-18' }],
    khungGioTheoMa: KHUNG,
  });
  assert.deepEqual(loi, [{ index: 0, ngay: '2026-12-18' }]);
});
