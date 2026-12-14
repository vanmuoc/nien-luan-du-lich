// src/validators/khachsan/authValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { validateHotelProfileUpdate } = require('./authValidator');

const HOP_LE = {
  KS_Ten: 'Khách sạn châu âu',
  KS_Email: 'hotel@example.com',
  KS_SDT: '0901234567',
};

test('hồ sơ: nhận đúng tên / email / sđt / mật khẩu tuỳ chọn', () => {
  const result = validateHotelProfileUpdate({
    ...HOP_LE,
    password: '1QAZ2wsx?',
  });
  assert.deepEqual(result, {
    KS_Ten: 'Khách sạn châu âu',
    KS_Email: 'hotel@example.com',
    KS_SDT: '0901234567',
    password: '1QAZ2wsx?',
  });
});

test('hồ sơ: ks_danhgia do hệ thống tự tính ⇒ bị bỏ qua', () => {
  const result = validateHotelProfileUpdate({
    ...HOP_LE,
    ks_danhgia: 5,
    KS_DanhGia: 4,
    ks_theodoi: 999,
  });
  assert.equal(result.ks_danhgia, undefined);
  assert.equal(result.KS_DanhGia, undefined);
  assert.equal(result.ks_theodoi, undefined);
  assert.deepEqual(Object.keys(result).sort(), ['KS_Email', 'KS_SDT', 'KS_Ten']);
});

test('hồ sơ: thiếu tên khách sạn ⇒ 422', () => {
  assert.throws(
    () => validateHotelProfileUpdate({ ...HOP_LE, KS_Ten: '   ' }),
    (error) =>
      error.status === 422 &&
      error.code === 'VALIDATION_ERROR' &&
      error.errors.some((item) => item.field === 'KS_Ten')
  );
});

test('hồ sơ: email sai định dạng ⇒ 422', () => {
  assert.throws(
    () => validateHotelProfileUpdate({ ...HOP_LE, KS_Email: 'hotel' }),
    (error) =>
      error.status === 422 &&
      error.code === 'VALIDATION_ERROR' &&
      error.errors.some((item) => item.field === 'KS_Email')
  );
});
