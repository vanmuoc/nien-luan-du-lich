// src/shared/utils/giaMacDinh.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { planMacDinhSave } = require('./giaMacDinh');

const HOM_NAY = '2026-12-14';

test('giaMacDinh: chưa có dòng đang mở ⇒ chèn mới', () => {
  assert.equal(
    planMacDinhSave({ openStart: null, ngayApDung: HOM_NAY, today: HOM_NAY }),
    'insert'
  );
});

test('giaMacDinh: giá hẹn áp dụng tương lai (17/12) ⇒ ghi đè, không sinh lịch sử', () => {
  // Ca thật AA.101: đang hẹn 5.000.000 từ 17/12, hôm nay 14/12.
  assert.equal(
    planMacDinhSave({ openStart: '2026-12-17', ngayApDung: '2026-12-14', today: HOM_NAY }),
    'overwrite'
  );
  assert.equal(
    planMacDinhSave({ openStart: '2026-12-17', ngayApDung: '2026-12-17', today: HOM_NAY }),
    'overwrite'
  );
});

test('giaMacDinh: dòng đang mở bắt đầu hôm nay ⇒ ghi đè', () => {
  assert.equal(
    planMacDinhSave({ openStart: '2026-12-14', ngayApDung: '2026-12-14', today: HOM_NAY }),
    'overwrite'
  );
});

test('giaMacDinh: ngày áp dụng sau ngày bắt đầu ⇒ đóng dòng cũ rồi chèn dòng mới', () => {
  // Giá đang hiệu lực từ 01/12, đổi từ 20/12: giữ 01/12–19/12 trong lịch sử.
  assert.equal(
    planMacDinhSave({ openStart: '2026-12-01', ngayApDung: '2026-12-20', today: HOM_NAY }),
    'replace'
  );
  // Giá hẹn 17/12, đổi từ 20/12: giữ 17/12–19/12 rồi mới đổi.
  assert.equal(
    planMacDinhSave({ openStart: '2026-12-17', ngayApDung: '2026-12-20', today: HOM_NAY }),
    'replace'
  );
});

test('giaMacDinh: dòng đã có hiệu lực từ quá khứ mà ngày áp dụng không sau ⇒ chặn', () => {
  assert.equal(
    planMacDinhSave({ openStart: '2026-12-01', ngayApDung: '2026-12-01', today: HOM_NAY }),
    'conflict'
  );
  assert.equal(
    planMacDinhSave({ openStart: '2026-12-01', ngayApDung: '2026-11-25', today: HOM_NAY }),
    'conflict'
  );
});

test('giaMacDinh: nhận Date từ pg, so sánh theo ngày địa phương', () => {
  // 17/12 00:00 giờ VN = 16/12 17:00Z.
  assert.equal(
    planMacDinhSave({
      openStart: new Date(2026, 11, 17),
      ngayApDung: '2026-12-14',
      today: HOM_NAY,
    }),
    'overwrite'
  );
});
