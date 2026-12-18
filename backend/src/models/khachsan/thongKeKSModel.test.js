// src/models/khachsan/thongKeKSModel.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { MONEY, NHOM } = require('./thongKeKSModel');

/**
 * `giathue` đã là số khách sạn **thực nhận sau khi trả phí sàn** (`GIA-01`), nên chỉ có
 * 2 cách tính. Thêm cách thứ ba trừ tiếp `dongia − giathue` là trừ phí sàn hai lần (`TK-03`).
 */
test('MONEY: chỉ 2 cách tính, không trừ phí sàn lần hai', () => {
  assert.deepEqual(Object.keys(MONEY).sort(), ['khach_tra', 'ks_nhan']);
  assert.equal(MONEY.ks_nhan, '(d.giathue * d.soluong)');
  assert.equal(MONEY.khach_tra, '(d.dongia * d.soluong)');
});

/**
 * Nhóm `khach_san` (`TK-15`): gom theo khách sạn trên **hóa đơn** (`ks_ma`), không lọc
 * loại dòng nên mỗi khách sạn một dòng gồm cả phòng + dịch vụ.
 */
test('NHOM.khach_san: gom theo khách sạn, không lọc loại dòng', () => {
  assert.deepEqual(NHOM.khach_san, {
    ma: 'd.ks_ma',
    ten: 'd.ks_ten',
    from: 'FROM dong d',
    nhom: 'd.ks_ma, d.ks_ten',
  });
  assert.equal(NHOM.khu.from, 'FROM dong d');
  assert.match(NHOM.phong.from, /loai_dong = 'phong'/);
});
