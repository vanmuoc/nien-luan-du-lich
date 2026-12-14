// src/validators/khachsan/kienNghiKSValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateKienNghiKSId,
  validateKienNghiKSListQuery,
  validateKienNghiKSBody,
  validateKienNghiKSReply,
} = require('./kienNghiKSValidator');

test('kienNghi KS list: mặc định trang 1 / 20 dòng, trạng thái all', () => {
  assert.deepEqual(validateKienNghiKSListQuery({}), {
    page: 1,
    pageSize: 20,
    limit: 20,
    offset: 0,
    q: null,
    trangThai: 'all',
  });
});

test('kienNghi KS list: lọc theo trạng thái hợp lệ', () => {
  const result = validateKienNghiKSListQuery({ trangThai: 'TTKN04', page: '2', pageSize: '50' });
  assert.equal(result.trangThai, 'TTKN04');
  assert.equal(result.page, 2);
  assert.equal(result.limit, 50);
});

test('kienNghi KS list: trạng thái lạ ⇒ 422', () => {
  assert.throws(
    () => validateKienNghiKSListQuery({ trangThai: 'DA_XU_LY' }),
    (error) =>
      error.status === 422 &&
      error.code === 'VALIDATION_ERROR' &&
      error.errors.some((item) => item.field === 'trangThai')
  );
});

test('kienNghi KS body: trim tiêu đề/nội dung hợp lệ', () => {
  const result = validateKienNghiKSBody({
    tieude: '  Đề nghị cập nhật ảnh  ',
    noidung: '  Nội dung kiến nghị đủ dài  ',
  });
  assert.equal(result.tieude, 'Đề nghị cập nhật ảnh');
  assert.equal(result.noidung, 'Nội dung kiến nghị đủ dài');
});

test('kienNghi KS body: tiêu đề < 5 và nội dung < 10 ký tự ⇒ 422 đủ trường', () => {
  assert.throws(
    () => validateKienNghiKSBody({ tieude: 'Lỗi', noidung: 'Ngắn' }),
    (error) => {
      const fields = error.errors.map((item) => item.field);
      return (
        error.status === 422 &&
        fields.includes('tieude') &&
        fields.includes('noidung')
      );
    }
  );
});

test('kienNghi KS body: nội dung quá 5000 ký tự ⇒ 422', () => {
  assert.throws(
    () => validateKienNghiKSBody({ tieude: 'Tiêu đề hợp lệ', noidung: 'x'.repeat(5001) }),
    (error) => error.errors.some((item) => item.field === 'noidung')
  );
});

test('kienNghi KS reply: nội dung rỗng ⇒ 422; hợp lệ thì trim', () => {
  assert.throws(
    () => validateKienNghiKSReply({ noidung: '   ' }),
    (error) => error.errors[0].field === 'noidung'
  );
  assert.deepEqual(validateKienNghiKSReply({ noidung: '  Đã bổ sung  ' }), {
    noidung: 'Đã bổ sung',
  });
});

test('kienNghi KS id: quá 10 ký tự ⇒ 422', () => {
  assert.throws(
    () => validateKienNghiKSId('KN000000001'),
    (error) => error.status === 422 && error.errors[0].field === 'id'
  );
});
