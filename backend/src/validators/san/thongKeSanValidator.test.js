// src/validators/san/thongKeSanValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateDoanhThuTongQuanQuery,
  validateDoanhThuThoiGianQuery,
  validateDanhGiaTongQuanQuery,
  validateLocDanhGiaQuery,
} = require('./thongKeSanValidator');

function batLoi422(fn) {
  assert.throws(fn, (error) => {
    assert.equal(error.status, 422);
    assert.equal(error.code, 'VALIDATION_ERROR');
    return true;
  });
}

test('sàn: thiếu ksMa ⇒ gộp toàn sàn (null)', () => {
  assert.equal(validateDoanhThuTongQuanQuery({}).ksMa, null);
  assert.equal(validateLocDanhGiaQuery({}).ksMa, null);
});

test('sàn: ksMa rỗng hoặc "all" ⇒ toàn sàn', () => {
  assert.equal(validateLocDanhGiaQuery({ ksMa: '' }).ksMa, null);
  assert.equal(validateLocDanhGiaQuery({ ksMa: 'all' }).ksMa, null);
});

test('sàn: mã khách sạn hợp lệ được giữ nguyên', () => {
  assert.equal(validateLocDanhGiaQuery({ ksMa: 'KS00000002' }).ksMa, 'KS00000002');
  assert.equal(validateDanhGiaTongQuanQuery({ ksMa: 'KS0000001' }).ksMa, 'KS0000001');
});

test('sàn: mã khách sạn sai dạng ⇒ 422', () => {
  batLoi422(() => validateLocDanhGiaQuery({ ksMa: 'KS 01' }));
  batLoi422(() => validateLocDanhGiaQuery({ ksMa: 'KS-01' }));
  batLoi422(() => validateLocDanhGiaQuery({ ksMa: 'K'.repeat(21) }));
});

test('sàn: bộ lọc doanh thu của khách sạn vẫn validate như cũ', () => {
  const ketQua = validateDoanhThuTongQuanQuery({
    tuNgay: '2026-12-01',
    denNgay: '2026-12-31',
    cheDo: 'khach_tra',
    trangThai: 'tat_ca',
    ksMa: 'KS00000002',
  });
  assert.equal(ketQua.tuNgay, '2026-12-01');
  assert.equal(ketQua.denNgay, '2026-12-31');
  assert.equal(ketQua.cheDo, 'khach_tra');
  assert.equal(ketQua.trangThai, 'tat_ca');
  assert.equal(ketQua.ksMa, 'KS00000002');

  batLoi422(() => validateDoanhThuTongQuanQuery({ cheDo: 'sai' }));
});

test('sàn: theo thời gian mặc định nhóm ngày + phân trang server', () => {
  const ketQua = validateDoanhThuThoiGianQuery({ ksMa: 'KS00000002' });
  assert.equal(ketQua.nhom, 'ngay');
  assert.equal(ketQua.ksMa, 'KS00000002');
  assert.ok(ketQua.limit > 0);
  assert.equal(ketQua.offset, 0);
});

test('sàn: tổng quan nhận xét không mặc định ngày (như màn khách sạn)', () => {
  const ketQua = validateDanhGiaTongQuanQuery({ ksMa: 'KS00000002' });
  assert.equal(ketQua.tuNgay, null);
  assert.equal(ketQua.denNgay, null);
  assert.equal(ketQua.ksMa, 'KS00000002');
});
