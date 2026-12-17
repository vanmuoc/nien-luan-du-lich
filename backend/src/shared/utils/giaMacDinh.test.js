// src/shared/utils/giaMacDinh.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { applyMacDinhSave, findCoverNext, planMacDinhSave } = require('./giaMacDinh');

const HOM_NAY = '2026-12-17';

/** Model giả: ghi lại thứ tự + tham số các lần ghi. */
function stubModel() {
  const calls = [];
  return {
    calls,
    updateMacDinhTaiNgay: async (client, params) => calls.push(['update', params]),
    closeMacDinhTruocNgay: async (client, params) => calls.push(['close', params]),
    insertMacDinh: async (client, params) => calls.push(['insert', params]),
  };
}

test('giaMacDinh: chưa có dòng nào ⇒ chèn dòng mở từ ngày áp dụng', () => {
  assert.deepEqual(planMacDinhSave({ ngayApDung: HOM_NAY, today: HOM_NAY }), {
    action: 'insert',
    ngay_ket_thuc: null,
  });
});

test('giaMacDinh: chỉ có dòng hẹn 20/12 ⇒ chèn giá bán trước tới 19/12, giữ dòng hẹn', () => {
  // Ca thật P0000009/P0000019: hôm nay 17/12, mọi khung giờ chỉ có giá hẹn từ 18–20/12.
  assert.deepEqual(
    planMacDinhSave({ nextStart: '2026-12-20', ngayApDung: HOM_NAY, today: HOM_NAY }),
    { action: 'insert_before', ngay_ket_thuc: '2026-12-19' }
  );
  assert.deepEqual(
    planMacDinhSave({ nextStart: '2026-12-18', ngayApDung: HOM_NAY, today: HOM_NAY }),
    { action: 'insert_before', ngay_ket_thuc: '2026-12-17' }
  );
});

test('giaMacDinh: dòng phủ bắt đầu đúng ngày áp dụng ⇒ ghi đè số tiền', () => {
  assert.deepEqual(
    planMacDinhSave({
      cover: { bat_dau: HOM_NAY, ket_thuc: HOM_NAY },
      ngayApDung: HOM_NAY,
      today: HOM_NAY,
    }),
    { action: 'overwrite', ngay_ket_thuc: HOM_NAY }
  );
  assert.deepEqual(
    planMacDinhSave({
      cover: { bat_dau: HOM_NAY, ket_thuc: null },
      ngayApDung: HOM_NAY,
      today: HOM_NAY,
    }),
    { action: 'overwrite', ngay_ket_thuc: null }
  );
});

test('giaMacDinh: dòng phủ bắt đầu trước ngày áp dụng ⇒ tách, giữ ngày kết thúc cũ', () => {
  assert.deepEqual(
    planMacDinhSave({
      cover: { bat_dau: '2026-12-01', ket_thuc: null },
      ngayApDung: '2026-12-20',
      today: HOM_NAY,
    }),
    { action: 'replace', ngay_ket_thuc: null }
  );
  assert.deepEqual(
    planMacDinhSave({
      cover: { bat_dau: '2026-12-01', ket_thuc: '2026-12-31' },
      ngayApDung: '2026-12-20',
      today: HOM_NAY,
    }),
    { action: 'replace', ngay_ket_thuc: '2026-12-31' }
  );
});

test('giaMacDinh: ngày áp dụng trước hôm nay ⇒ chặn, kể cả khi có dòng phủ', () => {
  assert.equal(planMacDinhSave({ ngayApDung: '2026-12-16', today: HOM_NAY }).action, 'conflict');
  assert.equal(
    planMacDinhSave({
      cover: { bat_dau: '2026-12-01', ket_thuc: null },
      ngayApDung: '2026-12-16',
      today: HOM_NAY,
    }).action,
    'conflict'
  );
});

test('giaMacDinh: nhận Date từ pg, so sánh theo ngày địa phương', () => {
  assert.deepEqual(
    planMacDinhSave({
      nextStart: new Date(2026, 11, 20),
      ngayApDung: new Date(2026, 11, 17),
      today: HOM_NAY,
    }),
    { action: 'insert_before', ngay_ket_thuc: '2026-12-19' }
  );
});

test('findCoverNext: chọn dòng phủ bắt đầu muộn nhất và dòng kế tiếp', () => {
  const rows = [
    { gp_id: 1, gp_ngaybatdau: '2026-12-01', gp_ngayketthuc: '2026-12-16' },
    { gp_id: 2, gp_ngaybatdau: '2026-12-17', gp_ngayketthuc: '2026-12-19' },
    { gp_id: 3, gp_ngaybatdau: '2026-12-20', gp_ngayketthuc: null },
    { gp_id: 4, gp_ngaybatdau: '2026-12-25', gp_ngayketthuc: null },
  ];
  const { cover, next } = findCoverNext(rows, HOM_NAY);
  assert.equal(cover.gp_id, 2);
  assert.equal(next.gp_id, 3);
});

test('findCoverNext: không có dòng phủ ⇒ cover null, next là dòng hẹn sớm nhất', () => {
  const rows = [
    { gp_id: 3, gp_ngaybatdau: '2026-12-20', gp_ngayketthuc: null },
    { gp_id: 2, gp_ngaybatdau: '2026-12-18', gp_ngayketthuc: null },
  ];
  const { cover, next } = findCoverNext(rows, HOM_NAY);
  assert.equal(cover, null);
  assert.equal(next.gp_id, 2);
});

test('findCoverNext: dòng phủ không có ngày bắt đầu vẫn tính là phủ', () => {
  const { cover } = findCoverNext([{ gp_id: 9, gp_ngaybatdau: null, gp_ngayketthuc: null }], HOM_NAY);
  assert.equal(cover.gp_id, 9);
});

test('applyMacDinhSave: ghi đè chỉ UPDATE, chèn giá bán trước kèm ngày kết thúc', async () => {
  const chenTruoc = stubModel();
  await applyMacDinhSave(chenTruoc, {}, {
    phong_ma: 'P1',
    kg_ma: 'KG1',
    ngay_ap_dung: HOM_NAY,
    gp_giathue: 600000,
    so_luong: 3,
    plan: { action: 'insert_before', ngay_ket_thuc: '2026-12-19' },
  });
  assert.deepEqual(chenTruoc.calls.map((call) => call[0]), ['insert']);
  assert.equal(chenTruoc.calls[0][1].ngay_ket_thuc, '2026-12-19');
  assert.equal(chenTruoc.calls[0][1].so_luong, 3);

  const ghiDe = stubModel();
  await applyMacDinhSave(ghiDe, {}, {
    phong_ma: 'P1',
    kg_ma: 'KG1',
    ngay_ap_dung: HOM_NAY,
    gp_giathue: 600000,
    so_luong: 3,
    plan: { action: 'overwrite', ngay_ket_thuc: null },
  });
  assert.deepEqual(ghiDe.calls.map((call) => call[0]), ['update']);

  const tach = stubModel();
  await applyMacDinhSave(tach, {}, {
    phong_ma: 'P1',
    kg_ma: 'KG1',
    ngay_ap_dung: '2026-12-20',
    gp_giathue: 600000,
    so_luong: 1,
    plan: { action: 'replace', ngay_ket_thuc: null },
  });
  assert.deepEqual(tach.calls.map((call) => call[0]), ['close', 'insert']);
  assert.equal(tach.calls[0][1].ngay_ket_thuc, '2026-12-19');
});
