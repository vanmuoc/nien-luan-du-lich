// src/validators/khachsan/checkinDvksValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  formatDateOnly,
  previousDateOnly,
  nextDateOnly,
} = require('../../shared/utils/dateOnly');
const {
  validateDichVuQuery,
  validateCheckinBody,
  validateDvksMaParam,
  validateNgayParam,
} = require('./checkinDvksValidator');
const { TRANG_THAI_DICH_VU } = require('../../shared/constants/checkinDvks');

const homNay = formatDateOnly(new Date());

/** Ngày cách hôm nay `soNgay` ngày (âm để lùi). */
function ngayCong(soNgay) {
  const buoc = soNgay >= 0 ? nextDateOnly : previousDateOnly;
  let ketQua = homNay;
  for (let i = 0; i < Math.abs(soNgay); i += 1) ketQua = buoc(ketQua);
  return ketQua;
}

function batLoi422(fn) {
  assert.throws(fn, (error) => {
    assert.equal(error.status, 422);
    assert.equal(error.code, 'VALIDATION_ERROR');
    return true;
  });
}

test('validateDichVuQuery: mặc định ngày do service lấy hôm nay, trang 1, 20 dòng', () => {
  const ketQua = validateDichVuQuery({});
  assert.equal(ketQua.ngay, null);
  assert.equal(ketQua.page, 1);
  assert.equal(ketQua.pageSize, 20);
  assert.equal(ketQua.trang_thai, null);
  assert.equal(ketQua.q, null);
});

test('validateDichVuQuery: nhận trạng thái hợp lệ và chặn trạng thái lạ', () => {
  assert.equal(
    validateDichVuQuery({ trang_thai: TRANG_THAI_DICH_VU.DANG_DUNG }).trang_thai,
    TRANG_THAI_DICH_VU.DANG_DUNG
  );
  assert.equal(
    validateDichVuQuery({ trang_thai: 'da_dung' }).trang_thai,
    TRANG_THAI_DICH_VU.DA_DUNG
  );
  batLoi422(() => validateDichVuQuery({ trang_thai: 'DANG_O' }));
});

test('validateDichVuQuery: cửa sổ hôm qua .. hôm nay + 30', () => {
  assert.equal(validateDichVuQuery({ ngay: homNay }).ngay, homNay);
  assert.equal(validateDichVuQuery({ ngay: ngayCong(-1) }).ngay, ngayCong(-1));
  assert.equal(validateDichVuQuery({ ngay: ngayCong(30) }).ngay, ngayCong(30));

  batLoi422(() => validateDichVuQuery({ ngay: ngayCong(-2) }));
  batLoi422(() => validateDichVuQuery({ ngay: ngayCong(31) }));
  batLoi422(() => validateDichVuQuery({ ngay: '18/12/2026' }));
});

test('validateCheckinBody: chuẩn hoá dòng và ghi chú', () => {
  const ketQua = validateCheckinBody({
    dong: [{ dvksMa: 'DVS0000004', ngay: homNay, soLuong: 2 }],
    ghiChu: '  khách dùng chung  ',
  });
  assert.deepEqual(ketQua.dong, [{ dvksMa: 'DVS0000004', ngay: homNay, soLuong: 2 }]);
  assert.equal(ketQua.ghiChu, 'khách dùng chung');
});

test('validateCheckinBody: nhận tên trường snake_case từ client', () => {
  const ketQua = validateCheckinBody({
    dong: [{ dvks_ma: 'DVS0000004', ngay: homNay, so_luong: 1 }],
  });
  assert.deepEqual(ketQua.dong, [{ dvksMa: 'DVS0000004', ngay: homNay, soLuong: 1 }]);
  assert.equal(ketQua.ghiChu, null);
});

test('validateCheckinBody: chặn danh sách rỗng và dòng lặp', () => {
  batLoi422(() => validateCheckinBody({}));
  batLoi422(() => validateCheckinBody({ dong: [] }));
  batLoi422(() =>
    validateCheckinBody({
      dong: [
        { dvksMa: 'DVS0000004', ngay: homNay, soLuong: 1 },
        { dvksMa: 'DVS0000004', ngay: homNay, soLuong: 1 },
      ],
    })
  );
});

test('validateCheckinBody: soLuong phải là số nguyên 1..trần', () => {
  for (const soLuong of [0, -1, 1.5, 'x', 1001]) {
    batLoi422(() =>
      validateCheckinBody({ dong: [{ dvksMa: 'DVS0000004', ngay: homNay, soLuong }] })
    );
  }
  assert.equal(
    validateCheckinBody({ dong: [{ dvksMa: 'DVS0000004', ngay: homNay, soLuong: '2' }] }).dong[0]
      .soLuong,
    2
  );
});

test('validateCheckinBody: mã dịch vụ và ngày sai định dạng', () => {
  batLoi422(() => validateCheckinBody({ dong: [{ dvksMa: '', ngay: homNay, soLuong: 1 }] }));
  batLoi422(() =>
    validateCheckinBody({ dong: [{ dvksMa: 'DVS 0004', ngay: homNay, soLuong: 1 }] })
  );
  batLoi422(() =>
    validateCheckinBody({ dong: [{ dvksMa: 'DVS0000004', ngay: '2026-13-40', soLuong: 1 }] })
  );
});

test('validateCheckinBody: ghi chú tối đa 500 ký tự', () => {
  batLoi422(() =>
    validateCheckinBody({
      dong: [{ dvksMa: 'DVS0000004', ngay: homNay, soLuong: 1 }],
      ghiChu: 'x'.repeat(501),
    })
  );
});

test('validateDvksMaParam / validateNgayParam: đúng thì trả nguyên, sai thì 422', () => {
  assert.equal(validateDvksMaParam('DVS0000004'), 'DVS0000004');
  batLoi422(() => validateDvksMaParam(''));
  batLoi422(() => validateDvksMaParam('DVS 00004'));
  batLoi422(() => validateDvksMaParam('DVS00000044'));

  assert.equal(validateNgayParam(homNay), homNay);
  batLoi422(() => validateNgayParam('18/12/2026'));
  batLoi422(() => validateNgayParam('2026-13-40'));
});
