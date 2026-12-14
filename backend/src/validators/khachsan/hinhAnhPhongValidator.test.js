// src/validators/khachsan/hinhAnhPhongValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validatePhongQuery,
  validateImageId,
  validateAddBody,
  validateUpdateBody,
  validateOrderBody,
} = require('./hinhAnhPhongValidator');

test('ảnh phòng: query bắt buộc mã phòng', () => {
  assert.deepEqual(validatePhongQuery({ phongMa: '  P0000001  ' }), { phongMa: 'P0000001' });
  assert.throws(
    () => validatePhongQuery({}),
    (error) =>
      error.status === 422 &&
      error.code === 'VALIDATION_ERROR' &&
      error.errors.some((item) => item.field === 'phongMa')
  );
});

test('ảnh phòng: mã phòng quá 10 ký tự ⇒ 422', () => {
  assert.throws(
    () => validatePhongQuery({ phongMa: 'P0000000001' }),
    (error) => error.errors.some((item) => item.field === 'phongMa')
  );
});

test('ảnh phòng: mã ảnh rỗng hoặc quá 10 ký tự ⇒ 422', () => {
  assert.equal(validateImageId(' HP0000001 '), 'HP0000001');
  for (const value of ['', null, 'HP000000001']) {
    assert.throws(
      () => validateImageId(value),
      (error) => error.status === 422 && error.errors[0].field === 'id'
    );
  }
});

test('ảnh phòng: thêm ảnh đọc metadata JSON theo thứ tự file', () => {
  const result = validateAddBody({
    phong_ma: 'P0000001',
    metadata: JSON.stringify([
      { mota: '  View biển  ', anhchinh: true },
      { mota: '', anhchinh: 'false' },
    ]),
  });
  assert.equal(result.phong_ma, 'P0000001');
  assert.deepEqual(result.metadata, [
    { mota: 'View biển', anhchinh: true },
    { mota: null, anhchinh: false },
  ]);
});

test('ảnh phòng: metadata không phải JSON hoặc không phải mảng ⇒ 422', () => {
  for (const metadata of ['không phải json', JSON.stringify({ a: 1 })]) {
    assert.throws(
      () => validateAddBody({ phong_ma: 'P0000001', metadata }),
      (error) => error.errors.some((item) => item.field === 'metadata')
    );
  }
});

test('ảnh phòng: metadata quá 10 phần tử hoặc mô tả quá 255 ký tự ⇒ 422', () => {
  assert.throws(
    () =>
      validateAddBody({
        phong_ma: 'P0000001',
        metadata: JSON.stringify(Array.from({ length: 11 }, () => ({}))),
      }),
    (error) => error.errors.some((item) => item.field === 'metadata')
  );

  assert.throws(
    () =>
      validateAddBody({
        phong_ma: 'P0000001',
        metadata: JSON.stringify([{ mota: 'a'.repeat(256) }]),
      }),
    (error) => error.errors.some((item) => item.field === 'metadata[0].mota')
  );
});

test('ảnh phòng: metadata bỏ trống coi như mảng rỗng', () => {
  assert.deepEqual(validateAddBody({ phong_ma: 'P0000001' }).metadata, []);
  assert.deepEqual(validateAddBody({ phong_ma: 'P0000001', metadata: '' }).metadata, []);
});

test('ảnh phòng: sửa ảnh phải gửi ít nhất một trường', () => {
  assert.throws(
    () => validateUpdateBody({}),
    (error) => error.errors.some((item) => item.field === 'body')
  );
  assert.deepEqual(validateUpdateBody({ haphong_mota: '  Mô tả  ' }), {
    haphong_mota: 'Mô tả',
  });
  assert.deepEqual(validateUpdateBody({ haphong_mota: '' }), { haphong_mota: null });
  assert.deepEqual(validateUpdateBody({ haphong_anhchinh: true }), {
    haphong_anhchinh: true,
  });
});

test('ảnh phòng: sửa ảnh chính nhận chuỗi "true"/"false"', () => {
  assert.deepEqual(validateUpdateBody({ haphong_anhchinh: 'true' }), {
    haphong_anhchinh: true,
  });
  assert.deepEqual(validateUpdateBody({ haphong_anhchinh: 'false' }), {
    haphong_anhchinh: false,
  });
  assert.throws(
    () => validateUpdateBody({ haphong_anhchinh: 'không' }),
    (error) => error.errors.some((item) => item.field === 'haphong_anhchinh')
  );
});

test('ảnh phòng: mô tả quá 255 ký tự ⇒ 422', () => {
  assert.throws(
    () => validateUpdateBody({ haphong_mota: 'a'.repeat(256) }),
    (error) => error.errors.some((item) => item.field === 'haphong_mota')
  );
});

test('ảnh phòng: đổi thứ tự cần mã phòng và mảng items không rỗng', () => {
  assert.throws(
    () => validateOrderBody({ phongMa: 'P0000001', items: [] }),
    (error) => error.errors.some((item) => item.field === 'items')
  );
  assert.throws(
    () => validateOrderBody({ items: [{ haphong_ma: 'HP0000001', haphong_sothutu: 0 }] }),
    (error) => error.errors.some((item) => item.field === 'phongMa')
  );
});

test('ảnh phòng: đổi thứ tự chuẩn hoá số thứ tự', () => {
  const result = validateOrderBody({
    phongMa: 'P0000001',
    items: [
      { haphong_ma: 'HP0000002', haphong_sothutu: '1' },
      { haphong_ma: 'HP0000001', haphong_sothutu: 0 },
    ],
  });
  assert.equal(result.phongMa, 'P0000001');
  assert.deepEqual(result.items, [
    { haphong_ma: 'HP0000002', haphong_sothutu: 1 },
    { haphong_ma: 'HP0000001', haphong_sothutu: 0 },
  ]);
});

test('ảnh phòng: đổi thứ tự thiếu số thứ tự hoặc số âm ⇒ 422', () => {
  assert.throws(
    () => validateOrderBody({ phongMa: 'P0000001', items: [{ haphong_ma: 'HP0000001' }] }),
    (error) => error.errors.some((item) => item.field === 'items[0].haphong_sothutu')
  );
  assert.throws(
    () =>
      validateOrderBody({
        phongMa: 'P0000001',
        items: [{ haphong_ma: 'HP0000001', haphong_sothutu: -1 }],
      }),
    (error) => error.errors.some((item) => item.field === 'items[0].haphong_sothutu')
  );
});
