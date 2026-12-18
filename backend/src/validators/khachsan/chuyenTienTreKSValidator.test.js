// src/validators/khachsan/chuyenTienTreKSValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateLttMa,
  validateChuyenTienTreQuery,
  validateXuLyBody,
} = require('./chuyenTienTreKSValidator');

const laLoi422 = (field) => (error) =>
  error.status === 422 &&
  error.code === 'VALIDATION_ERROR' &&
  error.errors.some((item) => item.field === field);

test('mã TT: đúng khuôn TT########, tự viết hoa', () => {
  assert.equal(validateLttMa('tt00000012'), 'TT00000012');
});

test('mã TT sai khuôn ⇒ 422', () => {
  for (const ma of ['TT12', 'HD00000012', 'TT0000001A', '', null]) {
    assert.throws(() => validateLttMa(ma), laLoi422('lttMa'), String(ma));
  }
});

test('query: mặc định trang 1 / 20 dòng, lọc TRA_TRE', () => {
  const result = validateChuyenTienTreQuery({});
  assert.equal(result.page, 1);
  assert.equal(result.pageSize, 20);
  assert.equal(result.limit, 20);
  assert.equal(result.offset, 0);
  assert.equal(result.trangThai, 'TRA_TRE');
  assert.equal(result.q, '');
});

test('query: nhận ba trạng thái của tab + TAT_CA', () => {
  for (const trangThai of ['TRA_TRE', 'DA_HOAN_TIEN', 'BO_QUA', 'TAT_CA']) {
    assert.equal(validateChuyenTienTreQuery({ trangThai }).trangThai, trangThai);
  }
  // Giá trị viết thường vẫn nhận, chuẩn hoá thành chữ hoa
  assert.equal(validateChuyenTienTreQuery({ trangThai: 'bo_qua' }).trangThai, 'BO_QUA');
});

test('query: trạng thái ngoài tab (DANG_GIU/DA_THANH_TOAN) ⇒ 422', () => {
  for (const trangThai of ['DANG_GIU', 'DA_THANH_TOAN', 'HET_HAN', 'DA_HUY']) {
    assert.throws(
      () => validateChuyenTienTreQuery({ trangThai }),
      laLoi422('trangThai'),
      trangThai
    );
  }
});

test('query: pageSize > 100 ⇒ 422 (FE-PAG-04)', () => {
  assert.throws(() => validateChuyenTienTreQuery({ pageSize: '500' }), laLoi422('pageSize'));
  assert.equal(validateChuyenTienTreQuery({ pageSize: '100' }).pageSize, 100);
});

test('query: từ khoá dài quá 50 ký tự ⇒ 422', () => {
  assert.throws(() => validateChuyenTienTreQuery({ q: 'a'.repeat(51) }), laLoi422('q'));
  assert.equal(validateChuyenTienTreQuery({ q: 'Nguyễn' }).q, 'Nguyễn');
});

test('PATCH: chỉ nhận DA_HOAN_TIEN / BO_QUA', () => {
  assert.deepEqual(validateXuLyBody({ trangThai: 'DA_HOAN_TIEN', ghiChu: ' Đã hoàn ' }), {
    trangThai: 'DA_HOAN_TIEN',
    ghiChu: 'Đã hoàn',
  });
  assert.deepEqual(validateXuLyBody({ trangThai: 'BO_QUA' }), {
    trangThai: 'BO_QUA',
    ghiChu: null,
  });

  for (const trangThai of ['TRA_TRE', 'DANG_GIU', '', undefined]) {
    assert.throws(
      () => validateXuLyBody({ trangThai }),
      laLoi422('trangThai'),
      String(trangThai)
    );
  }
});

test('PATCH: ghi chú tối đa 500 ký tự', () => {
  assert.throws(
    () => validateXuLyBody({ trangThai: 'BO_QUA', ghiChu: 'a'.repeat(501) }),
    laLoi422('ghiChu')
  );
  assert.equal(
    validateXuLyBody({ trangThai: 'BO_QUA', ghiChu: 'a'.repeat(500) }).ghiChu.length,
    500
  );
});
