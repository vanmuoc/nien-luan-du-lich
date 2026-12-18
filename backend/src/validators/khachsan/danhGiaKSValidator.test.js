// src/validators/khachsan/danhGiaKSValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateLoaiDanhGia,
  validateLoaiTieuChi,
  validateMaDoiTuong,
  validateDanhGiaKSQuery,
  validateDanhGiaTongQuanQuery,
  validateDanhGiaThoiGianQuery,
  validateDanhGiaNhomQuery,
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
  assert.equal(ketQua.trangThaiPhanHoi, null);
  assert.equal(ketQua.tuNgay, null);
  assert.equal(ketQua.denNgay, null);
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
  assert.equal(ketQua.trangThaiPhanHoi, 'chua');

  const all = validateDanhGiaKSQuery({ loai: 'all', sao: 'all' });
  assert.equal(all.loai, null);
  assert.equal(all.sao, null);
});

test('validateDanhGiaKSQuery: nhận đủ 4 loại nhận xét', () => {
  for (const loai of ['phong', 'dichvu', 'vesinh', 'phucvu']) {
    assert.equal(validateDanhGiaKSQuery({ loai }).loai, loai);
  }
});

test('validateDanhGiaKSQuery: loai/sao sai → 422', () => {
  batLoi422(() => validateDanhGiaKSQuery({ loai: 'sao' }));
  batLoi422(() => validateDanhGiaKSQuery({ sao: '6' }));
  batLoi422(() => validateDanhGiaKSQuery({ sao: '4.5' }));
});

test('validateDanhGiaKSQuery: bộ lọc khu/phòng/dịch vụ/ngày/trạng thái', () => {
  const ketQua = validateDanhGiaKSQuery({
    tuNgay: '2026-12-01',
    denNgay: '2026-12-31',
    khuMa: 'KHU0000001',
    phongMa: 'P0000030',
    dvksMa: 'DVS0000002',
    dmdvksMa: 'DMDV000001',
    trang_thai_phan_hoi: 'da',
  });
  assert.equal(ketQua.tuNgay, '2026-12-01');
  assert.equal(ketQua.denNgay, '2026-12-31');
  assert.equal(ketQua.khuMa, 'KHU0000001');
  assert.equal(ketQua.phongMa, 'P0000030');
  assert.equal(ketQua.dvksMa, 'DVS0000002');
  assert.equal(ketQua.dmdvksMa, 'DMDV000001');
  assert.equal(ketQua.trangThaiPhanHoi, 'da');

  batLoi422(() => validateDanhGiaKSQuery({ tuNgay: '2026-02-30' }));
  batLoi422(() =>
    validateDanhGiaKSQuery({ tuNgay: '2026-12-31', denNgay: '2026-12-01' })
  );
  batLoi422(() => validateDanhGiaKSQuery({ trang_thai_phan_hoi: 'khac' }));
  batLoi422(() => validateDanhGiaKSQuery({ khuMa: 'KHU 1; DROP' }));
});

test('validateDanhGiaKSQuery: lọc nhận xét của một đơn (hdksMa)', () => {
  assert.equal(validateDanhGiaKSQuery({}).hdksMa, null);
  assert.equal(validateDanhGiaKSQuery({ hdksMa: 'HD00000002' }).hdksMa, 'HD00000002');
  assert.equal(validateDanhGiaKSQuery({ hdksMa: ' all ' }).hdksMa, null);
  batLoi422(() => validateDanhGiaKSQuery({ hdksMa: 'HD00000002; DROP TABLE' }));
});

test('validateDanhGiaTongQuanQuery: không mặc định ngày (giữ hành vi màn cũ)', () => {
  const ketQua = validateDanhGiaTongQuanQuery({});
  assert.equal(ketQua.tuNgay, null);
  assert.equal(ketQua.denNgay, null);

  const coNgay = validateDanhGiaTongQuanQuery({
    tuNgay: '2026-12-01',
    denNgay: '2026-12-31',
    trangThai: 'chua',
  });
  assert.equal(coNgay.tuNgay, '2026-12-01');
  assert.equal(coNgay.denNgay, '2026-12-31');
  assert.equal(coNgay.trangThaiPhanHoi, 'chua');
});

test('validateDanhGiaThoiGianQuery: nhóm ngày/tháng/năm + phân trang', () => {
  const macDinh = validateDanhGiaThoiGianQuery({});
  assert.equal(macDinh.nhom, 'ngay');
  assert.equal(macDinh.page, 1);
  assert.equal(macDinh.pageSize, 20);

  const thang = validateDanhGiaThoiGianQuery({ nhom: 'thang', page: '2', pageSize: '500' });
  assert.equal(thang.nhom, 'thang');
  assert.equal(thang.page, 2);
  assert.equal(thang.pageSize, 100);
  assert.equal(thang.offset, 100);

  assert.equal(validateDanhGiaThoiGianQuery({ nhom: 'nam' }).nhom, 'nam');
  batLoi422(() => validateDanhGiaThoiGianQuery({ nhom: 'quy' }));
});

test('validateDanhGiaNhomQuery: 6 nhóm hợp lệ', () => {
  for (const nhom of ['loai', 'sao', 'khu', 'phong', 'dichvu', 'danh_muc_dich_vu']) {
    assert.equal(validateDanhGiaNhomQuery({ nhom }).nhom, nhom);
  }
  assert.equal(validateDanhGiaNhomQuery({}).nhom, 'loai');
  batLoi422(() => validateDanhGiaNhomQuery({ nhom: 'thoi_gian' }));
});

test('validatePhanHoiBody: bắt buộc nội dung, tối đa 1000 ký tự', () => {
  assert.deepEqual(validatePhanHoiBody({ phan_hoi: '  Cảm ơn bạn  ' }), {
    phan_hoi: 'Cảm ơn bạn',
  });
  batLoi422(() => validatePhanHoiBody({}));
  batLoi422(() => validatePhanHoiBody({ phan_hoi: 'x'.repeat(1001) }));
});
