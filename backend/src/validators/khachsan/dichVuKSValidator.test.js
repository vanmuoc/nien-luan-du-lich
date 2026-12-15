// src/validators/khachsan/dichVuKSValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateDichVuKSId,
  validateDichVuKSListQuery,
  validateDichVuKSBody,
  validateDichVuKSCreateBody,
  validateDichVuKSTonQuery,
} = require('./dichVuKSValidator');

const baseBody = {
  dvks_ten: 'Buffet sáng',
  dvks_mota: 'Mô tả',
  dvks_khunggiobatdauphucvu: '06:00',
  dvks_khunggiothoiphucvu: '09:30:00',
  dvks_soluotphucphutoidatrongngay: '50',
  ndv_ma: 'NDV_4043',
  dmdvks_ma: 'DVKS000001',
  khuMa: ['KHU0000001', 'KHU0000001', 'KHU0000002'],
};

const createBody = { ...baseBody, gdv_gia: '150000' };

test('dichVuKS body: chuẩn hoá giờ và bỏ trùng khu', () => {
  const result = validateDichVuKSBody(baseBody);
  assert.equal(result.dvks_khunggiobatdauphucvu, '06:00');
  assert.equal(result.dvks_khunggiothoiphucvu, '09:30');
  assert.deepEqual(result.khuMa, ['KHU0000001', 'KHU0000002']);
  assert.equal(result.dvks_soluotphucphutoidatrongngay, 50);
});

test('dichVuKS body: giờ kết thúc không sau giờ bắt đầu ⇒ 422', () => {
  assert.throws(
    () => validateDichVuKSBody({ ...baseBody, dvks_khunggiothoiphucvu: '06:00' }),
    (error) =>
      error.status === 422 &&
      error.errors.some((item) => item.field === 'dvks_khunggiothoiphucvu')
  );
});

test('dichVuKS body: giờ sai định dạng ⇒ 422', () => {
  assert.throws(
    () => validateDichVuKSBody({ ...baseBody, dvks_khunggiobatdauphucvu: '25:00' }),
    (error) =>
      error.status === 422 &&
      error.errors.some((item) => item.field === 'dvks_khunggiobatdauphucvu')
  );
});

test('dichVuKS body: không chọn khu ⇒ 422', () => {
  assert.throws(
    () => validateDichVuKSBody({ ...baseBody, khuMa: [] }),
    (error) =>
      error.status === 422 && error.errors.some((item) => item.field === 'khuMa')
  );
});

test('dichVuKS body: thiếu ngành lá / danh mục ⇒ 422', () => {
  assert.throws(
    () => validateDichVuKSBody({ ...baseBody, ndv_ma: '', dmdvks_ma: '' }),
    (error) =>
      error.status === 422 &&
      error.errors.some((item) => item.field === 'ndv_ma') &&
      error.errors.some((item) => item.field === 'dmdvks_ma')
  );
});

test('dichVuKS body: không nhận 4 cột thống kê từ client', () => {
  const result = validateDichVuKSBody({
    ...baseBody,
    dvks_danhgia: 5,
    dvks_luotxem: 100,
    dvks_luotthich: 10,
    dvks_luotmua: 3,
  });
  assert.equal(result.dvks_danhgia, undefined);
  assert.equal(result.dvks_luotxem, undefined);
  assert.equal(result.dvks_luotthich, undefined);
  assert.equal(result.dvks_luotmua, undefined);
});

test('dichVuKS list: nhận phân trang + bộ lọc khu/danh mục', () => {
  const result = validateDichVuKSListQuery({
    page: '2',
    pageSize: '10',
    q: 'buffet',
    khuMa: 'KHU0000001',
    dmdvksMa: 'DVKS000001',
  });
  assert.equal(result.page, 2);
  assert.equal(result.limit, 10);
  assert.equal(result.q, 'buffet');
  assert.equal(result.khuMa, 'KHU0000001');
  assert.equal(result.dmdvksMa, 'DVKS000001');
});

test('dichVuKS list: cờ chuaPhanLoai chỉ bật với 1/true', () => {
  assert.equal(validateDichVuKSListQuery({ chuaPhanLoai: '1' }).chuaPhanLoai, true);
  assert.equal(validateDichVuKSListQuery({ chuaPhanLoai: 'true' }).chuaPhanLoai, true);
  assert.equal(validateDichVuKSListQuery({ chuaPhanLoai: '0' }).chuaPhanLoai, false);
  assert.equal(validateDichVuKSListQuery({}).chuaPhanLoai, false);
});

test('dichVuKS list: từ khoá quá 50 ký tự ⇒ 422', () => {  assert.throws(
    () => validateDichVuKSListQuery({ q: 'a'.repeat(51) }),
    (error) => error.status === 422 && error.errors[0].field === 'q'
  );
});

test('dichVuKS id: rỗng hoặc quá 10 ký tự ⇒ 422', () => {
  assert.throws(() => validateDichVuKSId(''), (error) => error.status === 422);
  assert.throws(() => validateDichVuKSId('DVS00000011'), (error) => error.status === 422);
  assert.equal(validateDichVuKSId(' DVS0000001 '), 'DVS0000001');
});

test('dichVuKS create: thiếu giờ bắt đầu/kết thúc phục vụ ⇒ 422', () => {
  assert.throws(
    () =>
      validateDichVuKSCreateBody({
        ...createBody,
        dvks_khunggiobatdauphucvu: '',
        dvks_khunggiothoiphucvu: '',
      }),
    (error) =>
      error.status === 422 &&
      error.errors.some((item) => item.field === 'dvks_khunggiobatdauphucvu') &&
      error.errors.some((item) => item.field === 'dvks_khunggiothoiphucvu')
  );
});

test('dichVuKS create: thiếu giá ⇒ 422', () => {
  assert.throws(
    () => validateDichVuKSCreateBody({ ...createBody, gdv_gia: '' }),
    (error) => error.status === 422 && error.errors.some((item) => item.field === 'gdv_gia')
  );
});

test('dichVuKS create: giá âm ⇒ 422', () => {
  assert.throws(
    () => validateDichVuKSCreateBody({ ...createBody, gdv_gia: '-1' }),
    (error) => error.status === 422 && error.errors.some((item) => item.field === 'gdv_gia')
  );
});

test('dichVuKS create: đủ giờ + giá ⇒ trả gdv_gia dạng số', () => {
  const result = validateDichVuKSCreateBody(createBody);
  assert.equal(result.gdv_gia, 150000);
});

test('dichVuKS update: không bắt buộc giờ và giá (dữ liệu cũ vẫn sửa được)', () => {
  const result = validateDichVuKSBody({
    ...baseBody,
    dvks_khunggiobatdauphucvu: '',
    dvks_khunggiothoiphucvu: '',
  });
  assert.equal(result.dvks_khunggiobatdauphucvu, null);
  assert.equal(result.dvks_khunggiothoiphucvu, null);
  assert.equal(result.gdv_gia, undefined);
});

/* ===== Số lượt phục vụ tối đa / ngày = trần tồn (UC-KH-DATPHONG-02) ===== */

test('dichVuKS body: thiếu số lượt phục vụ tối đa ⇒ 422', () => {
  assert.throws(
    () => validateDichVuKSBody({ ...baseBody, dvks_soluotphucphutoidatrongngay: '' }),
    (error) =>
      error.status === 422 &&
      error.errors.some((item) => item.field === 'dvks_soluotphucphutoidatrongngay')
  );
});

test('dichVuKS body: số lượt 0 hoặc âm ⇒ 422 (bỏ nghĩa "0 = không giới hạn")', () => {
  for (const value of ['0', '-5']) {
    assert.throws(
      () => validateDichVuKSBody({ ...baseBody, dvks_soluotphucphutoidatrongngay: value }),
      (error) =>
        error.status === 422 &&
        error.errors.some(
          (item) =>
            item.field === 'dvks_soluotphucphutoidatrongngay' &&
            item.message === 'Số lượt phục vụ tối đa mỗi ngày phải từ 1 trở lên'
        ),
      `giá trị ${value} phải bị chặn`
    );
  }
});

test('dichVuKS body: số lượt >= 1 giữ đúng số nguyên', () => {
  assert.equal(
    validateDichVuKSBody({ ...baseBody, dvks_soluotphucphutoidatrongngay: '1' })
      .dvks_soluotphucphutoidatrongngay,
    1
  );
});

/* ===== Query xem tồn theo ngày ===== */

test('dichVuKS tồn: soNgay mặc định 7', () => {
  assert.deepEqual(validateDichVuKSTonQuery({}), { soNgay: 7 });
});

test('dichVuKS tồn: soNgay 1, 7, 30 hợp lệ', () => {
  assert.deepEqual(validateDichVuKSTonQuery({ soNgay: '1' }), { soNgay: 1 });
  assert.deepEqual(validateDichVuKSTonQuery({ soNgay: 7 }), { soNgay: 7 });
  assert.deepEqual(validateDichVuKSTonQuery({ soNgay: '30' }), { soNgay: 30 });
});

test('dichVuKS tồn: soNgay 0, 31 hoặc chữ ⇒ 422', () => {
  for (const value of ['0', '31', 'abc', '1.5']) {
    assert.throws(
      () => validateDichVuKSTonQuery({ soNgay: value }),
      (error) => error.status === 422 && error.errors[0].field === 'soNgay',
      `giá trị ${value} phải bị chặn`
    );
  }
});
