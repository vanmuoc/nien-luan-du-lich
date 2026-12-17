// src/validators/khachsan/hinhAnhKhachSanValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateImageId,
  validateAddBody,
  validateUpdateBody,
  validateOrderBody,
} = require('./hinhAnhKhachSanValidator');

const laLoi422 = (field) => (error) =>
  error.status === 422 &&
  error.code === 'VALIDATION_ERROR' &&
  error.errors.some((item) => item.field === field);

test('ảnh khách sạn: mã ảnh rỗng hoặc quá 10 ký tự ⇒ 422', () => {
  assert.equal(validateImageId(' HKS0000001 '), 'HKS0000001');
  for (const value of ['', '   ', null, undefined, 'HKS00000001']) {
    assert.throws(() => validateImageId(value), laLoi422('id'));
  }
});

test('ảnh khách sạn: body thêm ảnh không gửi metadata ⇒ mảng rỗng', () => {
  assert.deepEqual(validateAddBody({}), { metadata: [] });
  assert.deepEqual(validateAddBody({ metadata: '' }), { metadata: [] });
});

test('ảnh khách sạn: metadata đọc theo thứ tự file, trim mô tả', () => {
  const result = validateAddBody({
    metadata: JSON.stringify([
      { mota: '  Hồ bơi vô cực  ', anhchinh: true },
      { mota: '', anhchinh: 'false' },
      { mota: '   ' },
    ]),
  });
  assert.deepEqual(result.metadata, [
    { mota: 'Hồ bơi vô cực', anhchinh: true },
    { mota: null, anhchinh: false },
    { mota: null, anhchinh: false },
  ]);
});

test('ảnh khách sạn: metadata không phải JSON hoặc không phải mảng ⇒ 422', () => {
  for (const metadata of ['không phải json', JSON.stringify({ a: 1 }), 123]) {
    assert.throws(() => validateAddBody({ metadata }), laLoi422('metadata'));
  }
});

test('ảnh khách sạn: metadata quá 10 phần tử hoặc mô tả quá 255 ký tự ⇒ 422', () => {
  assert.throws(
    () =>
      validateAddBody({
        metadata: JSON.stringify(Array.from({ length: 11 }, () => ({}))),
      }),
    laLoi422('metadata')
  );
  assert.throws(
    () => validateAddBody({ metadata: JSON.stringify([{ mota: 'a'.repeat(256) }]) }),
    laLoi422('metadata[0].mota')
  );
});

test('ảnh khách sạn: sửa ảnh phải gửi ít nhất một trường', () => {
  assert.throws(() => validateUpdateBody({}), laLoi422('body'));
  assert.deepEqual(validateUpdateBody({ haks_mota: '  Hồ bơi  ' }), {
    haks_mota: 'Hồ bơi',
  });
  assert.deepEqual(validateUpdateBody({ haks_mota: '' }), { haks_mota: null });
  assert.deepEqual(validateUpdateBody({ haks_anhchinh: true }), {
    haks_anhchinh: true,
  });
  assert.deepEqual(
    validateUpdateBody({ haks_mota: 'Ban công', haks_anhchinh: false }),
    { haks_mota: 'Ban công', haks_anhchinh: false }
  );
});

test('ảnh khách sạn: ảnh chính nhận chuỗi "true"/"false", giá trị lạ ⇒ 422', () => {
  assert.deepEqual(validateUpdateBody({ haks_anhchinh: 'true' }), {
    haks_anhchinh: true,
  });
  assert.deepEqual(validateUpdateBody({ haks_anhchinh: 'false' }), {
    haks_anhchinh: false,
  });
  assert.throws(
    () => validateUpdateBody({ haks_anhchinh: 'không' }),
    laLoi422('haks_anhchinh')
  );
});

test('ảnh khách sạn: mô tả quá 255 ký tự ⇒ 422', () => {
  assert.throws(
    () => validateUpdateBody({ haks_mota: 'a'.repeat(256) }),
    laLoi422('haks_mota')
  );
});

test('ảnh khách sạn: đổi thứ tự cần mảng items không rỗng', () => {
  assert.throws(() => validateOrderBody({}), laLoi422('items'));
  assert.throws(() => validateOrderBody({ items: [] }), laLoi422('items'));
  assert.throws(
    () => validateOrderBody({ items: [{ haks_sothutu: 0 }] }),
    laLoi422('items[0].haks_ma')
  );
  assert.throws(
    () => validateOrderBody({ items: [{ haks_ma: 'HKS00000001', haks_sothutu: 0 }] }),
    laLoi422('items[0].haks_ma')
  );
});

test('ảnh khách sạn: đổi thứ tự chuẩn hoá số thứ tự', () => {
  const result = validateOrderBody({
    items: [
      { haks_ma: 'HKS0000002', haks_sothutu: '1' },
      { haks_ma: ' HKS0000001 ', haks_sothutu: 0 },
    ],
  });
  assert.deepEqual(result.items, [
    { haks_ma: 'HKS0000002', haks_sothutu: 1 },
    { haks_ma: 'HKS0000001', haks_sothutu: 0 },
  ]);
});

test('ảnh khách sạn: đổi thứ tự thiếu số thứ tự hoặc số âm ⇒ 422', () => {
  assert.throws(
    () => validateOrderBody({ items: [{ haks_ma: 'HKS0000001' }] }),
    laLoi422('items[0].haks_sothutu')
  );
  assert.throws(
    () => validateOrderBody({ items: [{ haks_ma: 'HKS0000001', haks_sothutu: -1 }] }),
    laLoi422('items[0].haks_sothutu')
  );
});
