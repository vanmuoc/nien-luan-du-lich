// src/shared/utils/paging.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  parsePaging,
  buildMeta,
  chiaTrangTheoNhom,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
} = require('./paging');

test('parsePaging: thiếu query ⇒ trang 1, 20 dòng', () => {
  assert.deepEqual(parsePaging(), {
    page: 1,
    pageSize: DEFAULT_PAGE_SIZE,
    limit: DEFAULT_PAGE_SIZE,
    offset: 0,
  });
});

test('parsePaging: kẹp pageSize vượt trần về 100 (API-07)', () => {
  const paging = parsePaging({ page: '2', pageSize: '500' });
  assert.equal(paging.pageSize, MAX_PAGE_SIZE);
  assert.equal(paging.limit, MAX_PAGE_SIZE);
  assert.equal(paging.offset, MAX_PAGE_SIZE);
});

test('parsePaging: giá trị âm/không phải số dùng mặc định', () => {
  const paging = parsePaging({ page: '-3', pageSize: 'abc' });
  assert.equal(paging.page, 1);
  assert.equal(paging.pageSize, DEFAULT_PAGE_SIZE);
  assert.equal(paging.offset, 0);
});

test('buildMeta: tính totalPages làm tròn lên', () => {
  assert.deepEqual(buildMeta({ page: 2, pageSize: 20 }, 42), {
    page: 2,
    pageSize: 20,
    total: 42,
    totalPages: 3,
  });
});

test('buildMeta: danh sách rỗng ⇒ totalPages 0', () => {
  assert.equal(buildMeta({ page: 1, pageSize: 20 }, 0).totalPages, 0);
});

test('chiaTrangTheoNhom: nhóm 3 phòng, ngân sách 20 ⇒ 21 dòng/7 nhóm rồi 3 dòng/1 nhóm', () => {
  const nhom = Array.from({ length: 8 }, () => ({ so_phong: 3 }));
  const trang = chiaTrangTheoNhom(nhom, 20);
  assert.deepEqual(trang, [
    { batDau: 0, ketThuc: 7, soDong: 21 },
    { batDau: 7, ketThuc: 8, soDong: 3 },
  ]);
});

test('chiaTrangTheoNhom: không cắt nhóm qua trang (nhóm 9,10,9,9,21,15)', () => {
  const nhom = [9, 10, 9, 9, 21, 15].map((so_phong) => ({ so_phong }));
  const trang = chiaTrangTheoNhom(nhom, 20);
  assert.deepEqual(trang, [
    { batDau: 0, ketThuc: 3, soDong: 28 },
    { batDau: 3, ketThuc: 5, soDong: 30 },
    { batDau: 5, ketThuc: 6, soDong: 15 },
  ]);
});

test('chiaTrangTheoNhom: nhóm lớn hơn ngân sách vẫn trọn một trang', () => {
  const trang = chiaTrangTheoNhom([{ so_phong: 25 }, { so_phong: 2 }], 10);
  assert.deepEqual(trang, [
    { batDau: 0, ketThuc: 1, soDong: 25 },
    { batDau: 1, ketThuc: 2, soDong: 2 },
  ]);
});

test('chiaTrangTheoNhom: danh sách rỗng ⇒ không có trang nào', () => {
  assert.deepEqual(chiaTrangTheoNhom([], 20), []);
});
