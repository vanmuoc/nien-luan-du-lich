// src/validators/khachsan/tienNghiPhongValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateBulkAddBody,
  validateBulkRoomsBody,
  validateSummaryQuery,
} = require('./tienNghiPhongValidator');

const image = { link: '/uploads/tiennghi_phong/tnp-1.png', mota: '  View biển  ', anhchinh: true };

test('tiện nghi: thêm nhiều tiện nghi cùng lúc nhận đúng danh sách', () => {
  const result = validateBulkAddBody({
    phong_ma: '  P0000001  ',
    amenities: [
      { tn_ma: 'TN00000001', images: [image] },
      { tn_ma: 'TN00000002', images: [] },
    ],
  });

  assert.equal(result.phong_ma, 'P0000001');
  assert.equal(result.amenities.length, 2);
  assert.deepEqual(result.amenities[0], {
    tn_ma: 'TN00000001',
    images: [{ link: '/uploads/tiennghi_phong/tnp-1.png', mota: 'View biển', anhchinh: true }],
  });
  assert.deepEqual(result.amenities[1], { tn_ma: 'TN00000002', images: [] });
});

test('tiện nghi: thiếu mã phòng hoặc danh sách rỗng ⇒ 422', () => {
  for (const body of [
    { amenities: [{ tn_ma: 'TN00000001' }] },
    { phong_ma: 'P0000001', amenities: [] },
    { phong_ma: 'P0000001' },
    { phong_ma: 'P0000001', amenities: 'TN00000001' },
  ]) {
    assert.throws(
      () => validateBulkAddBody(body),
      (error) =>
        error.status === 422 &&
        error.code === 'VALIDATION_ERROR' &&
        error.errors.length > 0
    );
  }
});

test('tiện nghi: mỗi tiện nghi tối đa 10 ảnh ⇒ 422', () => {
  const images = Array.from({ length: 11 }, (_, index) => ({
    link: `/uploads/tiennghi_phong/tnp-${index}.png`,
  }));

  assert.throws(
    () => validateBulkAddBody({ phong_ma: 'P0000001', amenities: [{ tn_ma: 'TN00000001', images }] }),
    (error) => error.errors.some((item) => item.field === 'amenities[0].images')
  );

  const tenImages = images.slice(0, 10);
  assert.equal(
    validateBulkAddBody({
      phong_ma: 'P0000001',
      amenities: [{ tn_ma: 'TN00000001', images: tenImages }],
    }).amenities[0].images.length,
    10
  );
});

test('tiện nghi: ảnh phải có link /uploads/ và mô tả tối đa 255 ký tự', () => {
  const cases = [
    { link: '' },
    { link: 'https://example.com/anh.png' },
    { link: '/uploads/tiennghi_phong/tnp-1.png', mota: 'x'.repeat(256) },
  ];

  for (const badImage of cases) {
    assert.throws(
      () =>
        validateBulkAddBody({
          phong_ma: 'P0000001',
          amenities: [{ tn_ma: 'TN00000001', images: [badImage] }],
        }),
      (error) => error.errors.length > 0
    );
  }
});

test('tiện nghi: trùng mã tiện nghi trong cùng lần lưu ⇒ 422', () => {
  assert.throws(
    () =>
      validateBulkAddBody({
        phong_ma: 'P0000001',
        amenities: [
          { tn_ma: 'TN00000001', images: [] },
          { tn_ma: 'TN00000001', images: [] },
        ],
      }),
    (error) => error.errors.some((item) => item.field === 'amenities[1].tn_ma')
  );
});

test('tiện nghi: tối đa 50 tiện nghi mỗi lần ⇒ 422', () => {
  const amenities = Array.from({ length: 51 }, (_, index) => ({
    tn_ma: `TN${String(index).padStart(8, '0')}`,
    images: [],
  }));

  assert.throws(
    () => validateBulkAddBody({ phong_ma: 'P0000001', amenities }),
    (error) => error.errors.some((item) => item.field === 'amenities')
  );
});

test('tiện nghi hàng loạt: nhận mảng hoặc chuỗi phòng phân cách dấu phẩy', () => {
  const byArray = validateBulkRoomsBody({
    phongMas: [' P0000001 ', 'P0000002'],
    amenities: [{ tn_ma: 'TNC001', images: [image] }],
  });
  assert.deepEqual(byArray.phongMas, ['P0000001', 'P0000002']);
  assert.equal(byArray.amenities[0].images[0].anhchinh, true);

  const byString = validateSummaryQuery({ phongMas: 'P0000001, P0000002' });
  assert.deepEqual(byString.phongMas, ['P0000001', 'P0000002']);
});

test('tiện nghi hàng loạt: thiếu phòng, phòng lặp, mã quá 10 ký tự ⇒ 422', () => {
  for (const body of [
    { amenities: [{ tn_ma: 'TNC001' }] },
    { phongMas: '', amenities: [{ tn_ma: 'TNC001' }] },
    { phongMas: ['P0000001', 'P0000001'], amenities: [{ tn_ma: 'TNC001' }] },
    { phongMas: ['P0000000001'], amenities: [{ tn_ma: 'TNC001' }] },
    { phongMas: ['P0000001'], amenities: [] },
  ]) {
    assert.throws(
      () => validateBulkRoomsBody(body),
      (error) => error.status === 422 && error.errors.length > 0
    );
  }
});

test('tiện nghi hàng loạt: tối đa 200 phòng mỗi lần ⇒ 422', () => {
  const make = (count) =>
    Array.from({ length: count }, (_, index) => `P${String(index).padStart(9, '0')}`);

  assert.throws(
    () =>
      validateBulkRoomsBody({
        phongMas: make(201),
        amenities: [{ tn_ma: 'TNC001' }],
      }),
    (error) => error.errors.some((item) => item.field === 'phongMas')
  );

  assert.equal(
    validateBulkRoomsBody({
      phongMas: make(200),
      amenities: [{ tn_ma: 'TNC001' }],
    }).phongMas.length,
    200
  );
});

test('tiện nghi hàng loạt: query summary thiếu phòng ⇒ 422', () => {
  assert.throws(
    () => validateSummaryQuery({}),
    (error) => error.status === 422 && error.errors[0].field === 'phongMas'
  );
});
