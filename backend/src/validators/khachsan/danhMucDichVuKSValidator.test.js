// src/validators/khachsan/danhMucDichVuKSValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateDanhMucDichVuKSId,
  validateDanhMucDichVuKSBody,
} = require('./danhMucDichVuKSValidator');

test('danhMucDichVuKS body: đủ trường thì trim và giữ icon', () => {
  const result = validateDanhMucDichVuKSBody({
    dmdvks_ten: '  Dịch vụ ăn uống  ',
    dmdvks_mota: ' Mô tả ',
    dmdvks_icon: '/uploads/icons/icon-1.png',
  });
  assert.deepEqual(result, {
    dmdvks_ten: 'Dịch vụ ăn uống',
    dmdvks_mota: 'Mô tả',
    dmdvks_icon: '/uploads/icons/icon-1.png',
  });
});

test('danhMucDichVuKS body: sửa chỉ tên ⇒ không trả dmdvks_mota/dmdvks_icon (giữ nguyên dữ liệu cũ)', () => {
  const result = validateDanhMucDichVuKSBody({ dmdvks_ten: 'Giặt ủi' });
  assert.deepEqual(result, { dmdvks_ten: 'Giặt ủi' });
  assert.equal('dmdvks_icon' in result, false);
  assert.equal('dmdvks_mota' in result, false);
});

test('danhMucDichVuKS body: gửi icon rỗng ⇒ null (xoá icon có chủ đích)', () => {
  const result = validateDanhMucDichVuKSBody({ dmdvks_ten: 'Giặt ủi', dmdvks_icon: '' });
  assert.equal(result.dmdvks_icon, null);
});

test('danhMucDichVuKS body: thiếu tên ⇒ 422', () => {
  assert.throws(
    () => validateDanhMucDichVuKSBody({ dmdvks_ten: '   ' }),
    (error) => error.status === 422 && error.errors.some((item) => item.field === 'dmdvks_ten')
  );
});

test('danhMucDichVuKS id: mã quá 10 ký tự ⇒ 422', () => {
  assert.throws(
    () => validateDanhMucDichVuKSId('DVKS00000011'),
    (error) => error.status === 422 && error.errors.some((item) => item.field === 'id')
  );
});
