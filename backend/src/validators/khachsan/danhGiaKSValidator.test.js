// src/validators/khachsan/danhGiaKSValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateLoaiDanhGia,
  validateLoaiTieuChi,
  validateMaDoiTuong,
  validateDanhGiaKSQuery,
  validatePhanHoiBody,
} = require('./danhGiaKSValidator');

function batLoi422(fn) {
  assert.throws(fn, (error) => {
    assert.equal(error.status, 422);
    assert.equal(error.code, 'VALIDATION_ERROR');
    return true;
  });
}

test('validateLoaiDanhGia: chỉ nhận phong/dichvu', () => {
  assert.equal(validateLoaiDanhGia('phong'), 'phong');
  assert.equal(validateLoaiDanhGia(' dichvu '), 'dichvu');
  batLoi422(() => validateLoaiDanhGia('khac'));
  batLoi422(() => validateLoaiDanhGia(''));
  batLoi422(() => validateLoaiDanhGia('vesinh'));
});

test('validateLoaiTieuChi: chỉ nhận vesinh/phucvu (route phản hồi tiêu chí)', () => {
  assert.equal(validateLoaiTieuChi('vesinh'), 'vesinh');
  assert.equal(validateLoaiTieuChi(' PHUCVU '), 'phucvu');
  batLoi422(() => validateLoaiTieuChi('phong'));
  batLoi422(() => validateLoaiTieuChi(''));
});

test('validateMaDoiTuong: mã 1..10 ký tự hợp lệ', () => {
  assert.equal(validateMaDoiTuong('P0000140'), 'P0000140');
  batLoi422(() => validateMaDoiTuong('P0000140; DROP'));
  batLoi422(() => validateMaDoiTuong(''));
});

test('validateDanhGiaKSQuery: mặc định không lọc', () => {
  const ketQua = validateDanhGiaKSQuery({});
  assert.equal(ketQua.page, 1);
  assert.equal(ketQua.pageSize, 20);
  assert.equal(ketQua.loai, null);
  assert.equal(ketQua.sao, null);
  assert.equal(ketQua.chuaPhanHoi, false);
});

test('validateDanhGiaKSQuery: chuẩn hoá loai/sao/chua_phan_hoi + kẹp phân trang', () => {
  const ketQua = validateDanhGiaKSQuery({
    page: '2',
    pageSize: '500',
    loai: 'dichvu',
    sao: '4',
    chua_phan_hoi: 'true',
  });
  assert.equal(ketQua.page, 2);
  assert.equal(ketQua.pageSize, 100);
  assert.equal(ketQua.loai, 'dichvu');
  assert.equal(ketQua.sao, 4);
  assert.equal(ketQua.chuaPhanHoi, true);

  const all = validateDanhGiaKSQuery({ loai: 'all', sao: 'all' });
  assert.equal(all.loai, null);
  assert.equal(all.sao, null);
});

test('validateDanhGiaKSQuery: nhận đủ 4 loại nhận xét', () => {
  for (const loai of ['phong', 'dichvu', 'vesinh', 'phucvu']) {
    assert.equal(validateDanhGiaKSQuery({ loai }).loai, loai);
  }
});

test('validateDanhGiaKSQuery: loai/sao sai ⇒ 422', () => {
  batLoi422(() => validateDanhGiaKSQuery({ loai: 'sao' }));
  batLoi422(() => validateDanhGiaKSQuery({ sao: '6' }));
  batLoi422(() => validateDanhGiaKSQuery({ sao: '4.5' }));
});

test('validatePhanHoiBody: bắt buộc nội dung, tối đa 1000 ký tự', () => {
  assert.deepEqual(validatePhanHoiBody({ phan_hoi: '  Cảm ơn bạn  ' }), {
    phan_hoi: 'Cảm ơn bạn',
  });
  batLoi422(() => validatePhanHoiBody({}));
  batLoi422(() => validatePhanHoiBody({ phan_hoi: 'x'.repeat(1001) }));
});
