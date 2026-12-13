// src/validators/san/thongBaoAdminValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateThongBaoId,
  validateThongBaoListQuery,
  validateThongBaoBody,
} = require('./thongBaoAdminValidator');

test('thongBao admin list: mặc định trang 1 / 20 dòng, không từ khoá', () => {
  assert.deepEqual(validateThongBaoListQuery({}), {
    page: 1,
    pageSize: 20,
    limit: 20,
    offset: 0,
    q: null,
  });
});

test('thongBao admin body: trim tiêu đề/nội dung và đọc ksMas dạng JSON', () => {
  const result = validateThongBaoBody({
    tba_tieude: '  Tiêu đề  ',
    tba_noidung: '  Nội dung  ',
    ksMas: '["KS0000001","KS0000001","KS0000002"]',
  });
  assert.equal(result.tba_tieude, 'Tiêu đề');
  assert.equal(result.tba_noidung, 'Nội dung');
  assert.deepEqual(result.ksMas, ['KS0000001', 'KS0000002']);
});

test('thongBao admin body: ksMas dạng chuỗi phân cách dấu phẩy', () => {
  const result = validateThongBaoBody({
    tba_tieude: 'A',
    tba_noidung: 'B',
    ksMas: 'KS0000001, KS0000002',
  });
  assert.deepEqual(result.ksMas, ['KS0000001', 'KS0000002']);
});

test('thongBao admin body: thiếu tiêu đề, nội dung, khách sạn ⇒ 422 đủ trường', () => {
  assert.throws(
    () => validateThongBaoBody({ tba_tieude: ' ', tba_noidung: '', ksMas: '[]' }),
    (error) => {
      const fields = error.errors.map((item) => item.field);
      return (
        error.status === 422 &&
        error.code === 'VALIDATION_ERROR' &&
        fields.includes('tba_tieude') &&
        fields.includes('tba_noidung') &&
        fields.includes('ksMas')
      );
    }
  );
});

test('thongBao admin body: quá 100 khách sạn ⇒ 422', () => {
  const ksMas = Array.from({ length: 101 }, (_, index) => `KS${String(index).padStart(8, '0')}`);
  assert.throws(
    () => validateThongBaoBody({ tba_tieude: 'A', tba_noidung: 'B', ksMas }),
    (error) =>
      error.status === 422 && error.errors.some((item) => item.field === 'ksMas')
  );
});

test('thongBao admin id: quá 10 ký tự ⇒ 422', () => {
  assert.throws(
    () => validateThongBaoId('TBA00000001'),
    (error) => error.status === 422 && error.errors[0].field === 'id'
  );
});
