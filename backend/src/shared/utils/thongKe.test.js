// src/shared/utils/thongKe.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  CHE_DO_DOANH_THU,
  ALIAS_CHE_DO,
  toMoney,
  toNumber,
  toDiem,
  nhanLoaiDanhGia,
  nhanKy,
  laNgayHopLe,
} = require('./thongKe');

test('CHE_DO_DOANH_THU: chỉ 2 cách tính, `sau_phi` chỉ còn là alias của `ks_nhan`', () => {
  assert.deepEqual(CHE_DO_DOANH_THU, ['ks_nhan', 'khach_tra']);
  assert.equal(ALIAS_CHE_DO.sau_phi, 'ks_nhan');
  assert.equal(ALIAS_CHE_DO.khach_san_nhan, 'ks_nhan');
});

test('toMoney: làm tròn về đồng, null/NaN thành 0', () => {
  assert.equal(toMoney('150000.4'), 150000);
  assert.equal(toMoney('150000.5'), 150001);
  assert.equal(toMoney(null), 0);
  assert.equal(toMoney('abc'), 0);
});

test('toNumber/toDiem: giữ số, null khi không có điểm', () => {
  assert.equal(toNumber('12'), 12);
  assert.equal(toNumber(null), 0);
  assert.equal(toDiem('4.236'), 4.24);
  assert.equal(toDiem(null), null);
  assert.equal(toDiem(''), null);
});

test('nhanLoaiDanhGia: 4 loại nhận xét', () => {
  assert.equal(nhanLoaiDanhGia('phong'), 'Phòng');
  assert.equal(nhanLoaiDanhGia('dichvu'), 'Dịch vụ');
  assert.equal(nhanLoaiDanhGia('vesinh'), 'Vệ sinh');
  assert.equal(nhanLoaiDanhGia('phucvu'), 'Phục vụ');
});

test('nhanKy: ngày/tháng/năm', () => {
  assert.equal(nhanKy('ngay', '2026-12-18'), '18/12/2026');
  assert.equal(nhanKy('thang', '2026-12'), 'Tháng 12/2026');
  assert.equal(nhanKy('nam', '2026'), 'Năm 2026');
});

test('laNgayHopLe: kiểm tra ngày thật trên lịch', () => {
  assert.equal(laNgayHopLe('2026-12-18'), true);
  assert.equal(laNgayHopLe('2026-02-29'), false);
  assert.equal(laNgayHopLe('2026-1-1'), false);
  assert.equal(laNgayHopLe(''), false);
});
