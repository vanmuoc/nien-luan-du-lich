// src/validators/khachhang/danhGiaValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateDanhGiaBody,
  validateTieuChiBody,
  validateTieuChiParam,
  validateMaTrenUrl,
  validateAnhDanhGiaBody,
  validateDanhGiaCongKhaiQuery,
} = require('./danhGiaValidator');

function batLoi422(fn) {
  assert.throws(fn, (error) => {
    assert.equal(error.status, 422);
    assert.equal(error.code, 'VALIDATION_ERROR');
    assert.ok(Array.isArray(error.errors) && error.errors.length > 0);
    return true;
  });
}

test('validateDanhGiaBody: body hợp lệ ⇒ chuẩn hoá phòng + dịch vụ', () => {
  const ketQua = validateDanhGiaBody({
    phong: [{ phong_ma: 'P0000140', sao: 5, noi_dung: '  Sạch sẽ  ' }],
    dichVu: [{ dvks_ma: 'DVS0000001', sao: '4' }],
  });

  assert.deepEqual(ketQua.phong, [{ phong_ma: 'P0000140', sao: 5, noi_dung: 'Sạch sẽ' }]);
  assert.deepEqual(ketQua.dichVu, [{ dvks_ma: 'DVS0000001', sao: 4, noi_dung: null }]);
});

test('validateDanhGiaBody: không gửi mục nào ⇒ 422', () => {
  batLoi422(() => validateDanhGiaBody({}));
  batLoi422(() => validateDanhGiaBody({ phong: [], dichVu: [] }));
});

test('validateDanhGiaBody: số sao ngoài 1..5 hoặc không nguyên ⇒ 422', () => {
  batLoi422(() => validateDanhGiaBody({ phong: [{ phong_ma: 'P0000140', sao: 0 }] }));
  batLoi422(() => validateDanhGiaBody({ phong: [{ phong_ma: 'P0000140', sao: 6 }] }));
  batLoi422(() => validateDanhGiaBody({ phong: [{ phong_ma: 'P0000140', sao: 4.5 }] }));
  batLoi422(() => validateDanhGiaBody({ phong: [{ phong_ma: 'P0000140' }] }));
});

test('validateDanhGiaBody: mã sai định dạng ⇒ 422', () => {
  batLoi422(() => validateDanhGiaBody({ phong: [{ phong_ma: 'P0000140; DROP', sao: 5 }] }));
  batLoi422(() =>
    validateDanhGiaBody({ dichVu: [{ dvks_ma: 'DVS 0001', sao: 5 }] })
  );
});

test('validateDanhGiaBody: trùng phòng / trùng dịch vụ ⇒ 422', () => {
  batLoi422(() =>
    validateDanhGiaBody({
      phong: [
        { phong_ma: 'P0000140', sao: 5 },
        { phong_ma: 'P0000140', sao: 4 },
      ],
    })
  );
  batLoi422(() =>
    validateDanhGiaBody({
      dichVu: [
        { dvks_ma: 'DVS0000001', sao: 5 },
        { dvks_ma: 'DVS0000001', sao: 3 },
      ],
    })
  );
});

test('validateDanhGiaBody: nhận xét quá 1000 ký tự ⇒ 422', () => {
  batLoi422(() =>
    validateDanhGiaBody({
      phong: [{ phong_ma: 'P0000140', sao: 5, noi_dung: 'x'.repeat(1001) }],
    })
  );
});

test('validateDanhGiaBody: quá 30 mục ⇒ 422', () => {
  const nhieu = Array.from({ length: 31 }, (_, index) => ({
    phong_ma: `P${String(index).padStart(7, '0')}`,
    sao: 5,
  }));
  batLoi422(() => validateDanhGiaBody({ phong: nhieu }));
});

test('validateTieuChiBody: chuẩn hoá loai/sao/noi_dung', () => {
  assert.deepEqual(
    validateTieuChiBody({ loai: ' vesinh ', sao: '4', noi_dung: '  Sạch sẽ  ' }),
    { loai: 'VESINH', sao: 4, noi_dung: 'Sạch sẽ' }
  );
  assert.deepEqual(validateTieuChiBody({ loai: 'phucvu', sao: 5 }), {
    loai: 'PHUCVU',
    sao: 5,
    noi_dung: null,
  });
});

test('validateTieuChiBody: loai ngoài 2 tiêu chí, thiếu sao, quá 1000 ký tự ⇒ 422', () => {
  batLoi422(() => validateTieuChiBody({ loai: 'sachse', sao: 4 }));
  batLoi422(() => validateTieuChiBody({ loai: 'VESINH' }));
  batLoi422(() => validateTieuChiBody({ loai: 'VESINH', sao: 4.5 }));
  batLoi422(() =>
    validateTieuChiBody({ loai: 'VESINH', sao: 4, noi_dung: 'x'.repeat(1001) })
  );
});

test('validateTieuChiParam: vesinh/phucvu ⇒ VESINH/PHUCVU, khác ⇒ 422', () => {
  assert.equal(validateTieuChiParam('vesinh'), 'VESINH');
  assert.equal(validateTieuChiParam(' PHUCVU '), 'PHUCVU');
  batLoi422(() => validateTieuChiParam('khac'));
  batLoi422(() => validateTieuChiParam(''));
});

test('validateMaTrenUrl: mã 1..10 ký tự hợp lệ', () => {
  assert.equal(validateMaTrenUrl('P0000140'), 'P0000140');
  assert.equal(validateMaTrenUrl('DVS0000001'), 'DVS0000001');
  batLoi422(() => validateMaTrenUrl('P0000140; DROP'));
  batLoi422(() => validateMaTrenUrl(''));
});

test('validateAnhDanhGiaBody: mota là mảng hoặc JSON mảng, cắt khoảng trắng', () => {
  assert.deepEqual(validateAnhDanhGiaBody({ mota: ['  Sảnh tầng 1  ', ''] }), {
    mota: ['Sảnh tầng 1', null],
  });
  assert.deepEqual(validateAnhDanhGiaBody({ mota: '["Phòng sau khi dọn"]' }), {
    mota: ['Phòng sau khi dọn'],
  });
  assert.deepEqual(validateAnhDanhGiaBody({}), { mota: [] });
});

test('validateAnhDanhGiaBody: JSON sai, quá 5 mô tả, mô tả quá 200 ký tự ⇒ 422', () => {
  batLoi422(() => validateAnhDanhGiaBody({ mota: 'khong-phai-json' }));
  batLoi422(() => validateAnhDanhGiaBody({ mota: '{"a":1}' }));
  batLoi422(() => validateAnhDanhGiaBody({ mota: ['a', 'b', 'c', 'd', 'e', 'f'] }));
  batLoi422(() => validateAnhDanhGiaBody({ mota: ['x'.repeat(201)] }));
});

test('validateDanhGiaCongKhaiQuery: kẹp phân trang 1..100', () => {
  const ketQua = validateDanhGiaCongKhaiQuery({ page: '3', pageSize: '500' });
  assert.equal(ketQua.page, 3);
  assert.equal(ketQua.pageSize, 100);

  const rong = validateDanhGiaCongKhaiQuery({});
  assert.equal(rong.page, 1);
  assert.equal(rong.pageSize, 20);
});

test('validateDanhGiaCongKhaiQuery: lọc theo tiêu chí, không phân biệt hoa/thường', () => {
  assert.equal(validateDanhGiaCongKhaiQuery({ loai: 'vesinh' }).loai, 'vesinh');
  assert.equal(validateDanhGiaCongKhaiQuery({ loai: 'VESINH' }).loai, 'vesinh');
  assert.equal(validateDanhGiaCongKhaiQuery({ loai: 'PhucVu' }).loai, 'phucvu');
  assert.equal(validateDanhGiaCongKhaiQuery({ loai: '' }).loai, null);
  assert.equal(validateDanhGiaCongKhaiQuery({ loai: 'all' }).loai, null);

  batLoi422(() => validateDanhGiaCongKhaiQuery({ loai: 'khong-co' }));
});
