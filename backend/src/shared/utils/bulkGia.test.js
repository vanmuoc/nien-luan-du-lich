// src/shared/utils/bulkGia.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { buildBulkGiaPlan } = require('./bulkGia');

const ROOM_A = { phong_ma: 'P1', phong_ten: 'Deluxe1', dai_dien_ma: 'P1' };
const ROOM_B = { phong_ma: 'P2', phong_ten: 'Deluxe2', dai_dien_ma: 'P1' };
const HOM_NAY = '2026-12-17';

test('bulkGia: bỏ qua phòng đã đúng giá tại ngày, chỉ ghi phòng khác/thiếu', () => {
  const plan = buildBulkGiaPlan({
    rooms: [ROOM_A, { phong_ma: 'P3', phong_ten: 'Deluxe3', dai_dien_ma: 'P3' }],
    prices: [
      { phong_ma: 'P1', kg_ma: 'KG1', gp_giathue: '500000.00', gp_ngaybatdau: '2026-12-01' },
    ],
    dataArray: [{ kg_ma: 'KG1', gp_giathue: 500000 }],
    ngayApDung: '2026-12-20',
    today: HOM_NAY,
  });

  assert.equal(plan.writes.length, 1);
  assert.equal(plan.writes[0].phong_ma, 'P3');
  assert.equal(plan.writes[0].tu_gia, null);
  assert.equal(plan.writes[0].hanh_dong, 'insert');
  assert.deepEqual(plan.updated, [{ phong_ma: 'P3', phong_ten: 'Deluxe3' }]);
  assert.equal(plan.skipped.length, 1);
  assert.equal(plan.skipped[0].phong_ma, 'P1');
  assert.equal(plan.conflicts.length, 0);
});

test('bulkGia: phòng chỉ hẹn giá 20/12 vẫn được chèn giá bán trước dù trùng số tiền', () => {
  // Ca bí: hôm nay 17/12, phòng chỉ có dòng hẹn 20/12 giá 500.000. Nhập 500.000 cho
  // hôm nay ⇒ phải chèn [17/12 .. 19/12], không được bỏ qua vì "đã đúng giá".
  const plan = buildBulkGiaPlan({
    rooms: [ROOM_A],
    prices: [
      {
        phong_ma: 'P1',
        kg_ma: 'KG1',
        gp_giathue: '500000.00',
        gp_ngaybatdau: '2026-12-20',
        gp_ngayketthuc: null,
      },
    ],
    dataArray: [{ kg_ma: 'KG1', gp_giathue: 500000 }],
    ngayApDung: HOM_NAY,
    today: HOM_NAY,
  });

  assert.equal(plan.writes.length, 1);
  assert.equal(plan.writes[0].hanh_dong, 'insert_before');
  assert.equal(plan.writes[0].ngay_ket_thuc, '2026-12-19');
  assert.equal(plan.writes[0].tu_gia, null);
  assert.equal(plan.skipped.length, 0);
});

test('bulkGia: dòng phủ bắt đầu đúng ngày áp dụng ⇒ ghi đè số tiền', () => {
  const plan = buildBulkGiaPlan({
    rooms: [ROOM_A],
    prices: [
      {
        phong_ma: 'P1',
        kg_ma: 'KG1',
        gp_giathue: '500000.00',
        gp_ngaybatdau: HOM_NAY,
        gp_ngayketthuc: null,
      },
    ],
    dataArray: [{ kg_ma: 'KG1', gp_giathue: 650000 }],
    ngayApDung: HOM_NAY,
    today: HOM_NAY,
  });

  assert.equal(plan.writes.length, 1);
  assert.equal(plan.writes[0].hanh_dong, 'overwrite');
  assert.equal(plan.writes[0].tu_gia, 500000);
  assert.equal(plan.writes[0].ngay_ket_thuc, null);
});

test('bulkGia: dòng phủ bắt đầu trước ngày áp dụng ⇒ tách, giữ ngày kết thúc cũ', () => {
  const plan = buildBulkGiaPlan({
    rooms: [ROOM_A],
    prices: [
      {
        phong_ma: 'P1',
        kg_ma: 'KG1',
        gp_giathue: '500000.00',
        gp_ngaybatdau: '2026-12-01',
        gp_ngayketthuc: '2026-12-31',
      },
    ],
    dataArray: [{ kg_ma: 'KG1', gp_giathue: 650000 }],
    ngayApDung: '2026-12-20',
    today: HOM_NAY,
  });

  assert.equal(plan.writes.length, 1);
  assert.equal(plan.writes[0].hanh_dong, 'replace');
  assert.equal(plan.writes[0].ngay_ket_thuc, '2026-12-31');
});

test('bulkGia: giá đã đúng ở dòng phủ thì không ghi', () => {
  const plan = buildBulkGiaPlan({
    rooms: [ROOM_A],
    prices: [
      { phong_ma: 'P1', kg_ma: 'KG1', gp_giathue: '500000.00', gp_ngaybatdau: '2026-12-01' },
    ],
    dataArray: [{ kg_ma: 'KG1', gp_giathue: 500000 }],
    ngayApDung: '2026-12-20',
    today: HOM_NAY,
  });

  assert.equal(plan.writes.length, 0);
  assert.equal(plan.conflicts.length, 0);
  assert.equal(plan.skipped.length, 1);
});

test('bulkGia: phòng con đọc/ghi theo phòng đại diện', () => {
  const plan = buildBulkGiaPlan({
    rooms: [ROOM_B],
    prices: [
      { phong_ma: 'P1', kg_ma: 'KG1', gp_giathue: '500000.00', gp_ngaybatdau: '2026-12-01' },
    ],
    dataArray: [{ kg_ma: 'KG1', gp_giathue: 650000 }],
    ngayApDung: '2026-12-20',
    today: HOM_NAY,
  });

  assert.equal(plan.writes.length, 1);
  assert.equal(plan.writes[0].dai_dien_ma, 'P1');
  assert.equal(plan.writes[0].tu_gia, 500000);
  assert.equal(plan.writes[0].gp_giathue, 650000);
});

test('bulkGia: ngày áp dụng trước hôm nay ⇒ xung đột, không ghi phòng đó', () => {
  const plan = buildBulkGiaPlan({
    rooms: [ROOM_A],
    prices: [],
    dataArray: [{ kg_ma: 'KG1', gp_giathue: 650000 }],
    ngayApDung: '2026-12-16',
    today: HOM_NAY,
  });

  assert.equal(plan.writes.length, 0);
  assert.equal(plan.conflicts.length, 1);
  assert.equal(plan.conflicts[0].ngay_ap_dung, '2026-12-16');
});

test('bulkGia: mỗi khung giờ xử lý độc lập', () => {
  const plan = buildBulkGiaPlan({
    rooms: [ROOM_A],
    prices: [
      { phong_ma: 'P1', kg_ma: 'KG1', gp_giathue: '500000.00', gp_ngaybatdau: '2026-12-01' },
      { phong_ma: 'P1', kg_ma: 'KG2', gp_giathue: '700000.00', gp_ngaybatdau: '2026-12-01' },
    ],
    dataArray: [
      { kg_ma: 'KG1', gp_giathue: 500000 },
      { kg_ma: 'KG2', gp_giathue: 750000 },
    ],
    ngayApDung: '2026-12-20',
    today: HOM_NAY,
  });

  assert.equal(plan.writes.length, 1);
  assert.equal(plan.writes[0].kg_ma, 'KG2');
  assert.equal(plan.updated.length, 1);
});
