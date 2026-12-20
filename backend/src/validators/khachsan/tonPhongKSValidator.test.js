// src/validators/khachsan/tonPhongKSValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { formatDateOnly, nextDateOnly } = require('../../shared/utils/dateOnly');
const {
  validateLuoiQuery,
  validateChiTietQuery,
  validateDichVuQuery,
} = require('./tonPhongKSValidator');

const homNay = formatDateOnly(new Date());

/** Ngày cách hôm nay `soNgay` ngày (chỉ dùng số không âm). */
function ngayCong(soNgay) {
  let ketQua = homNay;
  for (let i = 0; i < soNgay; i += 1) ketQua = nextDateOnly(ketQua);
  return ketQua;
}

function batLoi422(fn) {
  assert.throws(fn, (error) => {
    assert.equal(error.status, 422);
    assert.equal(error.code, 'VALIDATION_ERROR');
    return true;
  });
}

test('validateLuoiQuery: mặc định hôm nay, trang 1, 20 dòng', () => {
  const ketQua = validateLuoiQuery({});
  assert.equal(ketQua.ngay, homNay);
  assert.equal(ketQua.page, 1);
  assert.equal(ketQua.pageSize, 20);
  assert.equal(ketQua.limit, 20);
  assert.equal(ketQua.offset, 0);
  assert.equal(ketQua.khu_ma, null);
  assert.equal(ketQua.tang_stt, null);
  assert.equal(ketQua.dmp_ma, null);
  assert.equal(ketQua.q, '');
  assert.equal(ketQua.chi_con_trong, false);
});

test('validateLuoiQuery: ngày hợp lệ trong cửa sổ 60 ngày (TON-14)', () => {
  const ngay = ngayCong(59);
  assert.equal(validateLuoiQuery({ ngay }).ngay, ngay);
});

test('validateLuoiQuery: ngày sai định dạng hoặc ngoài cửa sổ ⇒ 422', () => {
  batLoi422(() => validateLuoiQuery({ ngay: '16/12/2026' }));
  batLoi422(() => validateLuoiQuery({ ngay: '2026-02-30' }));
  batLoi422(() => validateLuoiQuery({ ngay: ngayCong(60) }));
});

test('validateLuoiQuery: bộ lọc và tìm kiếm hợp lệ', () => {
  const ketQua = validateLuoiQuery({
    khu_ma: 'KHU0000002',
    tang_stt: 'TANG000016',
    dmp_ma: 'DMP0000001',
    q: 'AA.10',
    chi_con_trong: '1',
    page: '2',
    pageSize: '50',
  });
  assert.equal(ketQua.khu_ma, 'KHU0000002');
  assert.equal(ketQua.tang_stt, 'TANG000016');
  assert.equal(ketQua.dmp_ma, 'DMP0000001');
  assert.equal(ketQua.q, 'AA.10');
  assert.equal(ketQua.chi_con_trong, true);
  assert.equal(ketQua.page, 2);
  assert.equal(ketQua.pageSize, 50);
  assert.equal(ketQua.offset, 50);
});

test('validateLuoiQuery: mã sai định dạng, từ khoá quá dài, pageSize vượt 100 ⇒ kẹp/lỗi', () => {
  batLoi422(() => validateLuoiQuery({ khu_ma: 'KHU 0000002' }));
  batLoi422(() => validateLuoiQuery({ q: 'x'.repeat(51) }));
  // pageSize vượt 100 bị kẹp theo §6.2, không phải lỗi.
  assert.equal(validateLuoiQuery({ pageSize: '500' }).pageSize, 100);
});

test('validateLuoiQuery: SĐT khách chỉ giữ chữ số, 3–15 số (TON-31)', () => {
  assert.equal(validateLuoiQuery({}).sdt, null);
  assert.equal(validateLuoiQuery({ sdt: '0798 239 093' }).sdt, '0798239093');
  // Dán số quốc tế ⇒ bỏ tiền tố 84 để khớp số lưu trong DB.
  assert.equal(validateLuoiQuery({ sdt: '+84 798-239-093' }).sdt, '798239093');
  assert.equal(validateLuoiQuery({ sdt: '9093' }).sdt, '9093');
  // Không có chữ số nào ⇒ không lọc (người dùng đang gõ dở).
  assert.equal(validateLuoiQuery({ sdt: 'abc' }).sdt, null);
  assert.equal(validateLuoiQuery({ sdt: '  ' }).sdt, null);
  batLoi422(() => validateLuoiQuery({ sdt: '1'.repeat(16) }));
});

test('validateChiTietQuery: bắt buộc đủ phòng, khung giờ, ngày', () => {
  const ketQua = validateChiTietQuery({
    phong_ma: 'P0000141',
    kg_ma: 'KG00000003',
    ngay: homNay,
  });
  assert.equal(ketQua.phong_ma, 'P0000141');
  assert.equal(ketQua.kg_ma, 'KG00000003');
  assert.equal(ketQua.ngay, homNay);

  batLoi422(() => validateChiTietQuery({ kg_ma: 'KG00000003', ngay: homNay }));
  batLoi422(() => validateChiTietQuery({ phong_ma: 'P0000141', ngay: homNay }));
  batLoi422(() => validateChiTietQuery({ phong_ma: 'P0000141', kg_ma: 'KG00000003' }));
  batLoi422(() =>
    validateChiTietQuery({ phong_ma: 'P0000141', kg_ma: 'KG00000003', ngay: '2026-13-01' })
  );
});

test('validateDichVuQuery: mặc định 7 ngày, tối đa 30 (TON-17)', () => {
  const macDinh = validateDichVuQuery({});
  assert.equal(macDinh.tu_ngay, homNay);
  assert.equal(macDinh.so_ngay, 7);
  assert.equal(macDinh.khu_ma, null);

  assert.equal(validateDichVuQuery({ so_ngay: '30' }).so_ngay, 30);
  batLoi422(() => validateDichVuQuery({ so_ngay: '31' }));
  batLoi422(() => validateDichVuQuery({ so_ngay: '0' }));
  batLoi422(() => validateDichVuQuery({ tu_ngay: '2020-01-01' }));
});
