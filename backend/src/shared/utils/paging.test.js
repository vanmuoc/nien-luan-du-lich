// src/shared/utils/paging.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { parsePaging, buildMeta, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } = require('./paging');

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
