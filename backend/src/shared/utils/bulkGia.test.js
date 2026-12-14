// src/shared/utils/bulkGia.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { buildBulkGiaPlan } = require('./bulkGia');

const ROOM_A = { phong_ma: 'P1', phong_ten: 'Deluxe1', dai_dien_ma: 'P1' };
const ROOM_B = { phong_ma: 'P2', phong_ten: 'Deluxe2', dai_dien_ma: 'P1' };

test('bulkGia: bỏ qua phòng đã đúng giá, chỉ ghi phòng khác/thiếu', () => {
  const plan = buildBulkGiaPlan({
    rooms: [ROOM_A, { phong_ma: 'P3', phong_ten: 'Deluxe3', dai_dien_ma: 'P3' }],
    prices: [
      { phong_ma: 'P1', kg_ma: 'KG1', gp_giathue: '500000.00', gp_ngaybatdau: '2026-12-01' },
    ],
    dataArray: [{ kg_ma: 'KG1', gp_giathue: 500000 }],
    ngayApDung: '2026-12-20',
  });

  assert.equal(plan.writes.length, 1);
  assert.equal(plan.writes[0].phong_ma, 'P3');
  assert.equal(plan.writes[0].tu_gia, null);
  assert.deepEqual(plan.updated, [{ phong_ma: 'P3', phong_ten: 'Deluxe3' }]);
  assert.equal(plan.skipped.length, 1);
  assert.equal(plan.skipped[0].phong_ma, 'P1');
  assert.equal(plan.conflicts.length, 0);
});

test('bulkGia: phòng con đọc/ghi theo phòng đại diện', () => {
  const plan = buildBulkGiaPlan({
    rooms: [ROOM_B],
    prices: [
      { phong_ma: 'P1', kg_ma: 'KG1', gp_giathue: '500000.00', gp_ngaybatdau: '2026-12-01' },
    ],
    dataArray: [{ kg_ma: 'KG1', gp_giathue: 650000 }],
    ngayApDung: '2026-12-20',
  });

  assert.equal(plan.writes.length, 1);
  assert.equal(plan.writes[0].dai_dien_ma, 'P1');
  assert.equal(plan.writes[0].tu_gia, 500000);
  assert.equal(plan.writes[0].gp_giathue, 650000);
});

test('bulkGia: ngày áp dụng trước/ngang ngày mở giá ⇒ xung đột, không ghi phòng đó', () => {
  const plan = buildBulkGiaPlan({
    rooms: [{ phong_ma: 'P1', phong_ten: 'Deluxe1', dai_dien_ma: 'P1' }],
    prices: [
      { phong_ma: 'P1', kg_ma: 'KG1', gp_giathue: '500000.00', gp_ngaybatdau: '2026-12-20' },
    ],
    dataArray: [{ kg_ma: 'KG1', gp_giathue: 650000 }],
    ngayApDung: '2026-12-20',
  });

  assert.equal(plan.writes.length, 0);
  assert.equal(plan.conflicts.length, 1);
  assert.equal(plan.conflicts[0].ngay_som_nhat, '2026-12-21');
});

test('bulkGia: giá đã đúng thì không báo xung đột dù ngày trùng', () => {
  const plan = buildBulkGiaPlan({
    rooms: [{ phong_ma: 'P1', phong_ten: 'Deluxe1', dai_dien_ma: 'P1' }],
    prices: [
      { phong_ma: 'P1', kg_ma: 'KG1', gp_giathue: '500000.00', gp_ngaybatdau: '2026-12-20' },
    ],
    dataArray: [{ kg_ma: 'KG1', gp_giathue: 500000 }],
    ngayApDung: '2026-12-20',
  });

  assert.equal(plan.writes.length, 0);
  assert.equal(plan.conflicts.length, 0);
  assert.equal(plan.skipped.length, 1);
});

test('bulkGia: mỗi khung giờ xử lý độc lập', () => {
  const plan = buildBulkGiaPlan({
    rooms: [{ phong_ma: 'P1', phong_ten: 'Deluxe1', dai_dien_ma: 'P1' }],
    prices: [
      { phong_ma: 'P1', kg_ma: 'KG1', gp_giathue: '500000.00', gp_ngaybatdau: '2026-12-01' },
      { phong_ma: 'P1', kg_ma: 'KG2', gp_giathue: '700000.00', gp_ngaybatdau: '2026-12-01' },
    ],
    dataArray: [
      { kg_ma: 'KG1', gp_giathue: 500000 },
      { kg_ma: 'KG2', gp_giathue: 750000 },
    ],
    ngayApDung: '2026-12-20',
  });

  assert.equal(plan.writes.length, 1);
  assert.equal(plan.writes[0].kg_ma, 'KG2');
  assert.equal(plan.updated.length, 1);
});
