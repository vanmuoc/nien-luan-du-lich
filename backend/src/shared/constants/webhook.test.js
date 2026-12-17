// src/shared/constants/webhook.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { KET_QUA, KET_QUA_CUOI, nenXuLyLai } = require('./webhook');

test('nenXuLyLai: kết quả cuối ⇒ gửi lại không xử lý nữa (idempotent)', () => {
  for (const kq of [...KET_QUA_CUOI]) {
    assert.equal(nenXuLyLai(kq), false, kq);
  }
  assert.equal(KET_QUA_CUOI.has(KET_QUA.THANH_CONG), true);
  assert.equal(KET_QUA_CUOI.has(KET_QUA.TRUNG), true);
  assert.equal(KET_QUA_CUOI.has(KET_QUA.DA_HUY_HOAN_TIEN), true);
});

test('nenXuLyLai: lần trước chưa thu được tiền ⇒ xử lý lại', () => {
  const chuaThu = [
    KET_QUA.KHONG_TIM_THAY,
    KET_QUA.SAI_KHACH_SAN,
    KET_QUA.SAI_SAN,
    KET_QUA.SAI_TAIKHOAN,
    KET_QUA.SAI_SO_TIEN,
    KET_QUA.THIEU_TIEN,
    KET_QUA.THIEU_CAU_HINH,
    KET_QUA.LOI,
  ];

  for (const kq of chuaThu) assert.equal(nenXuLyLai(kq), true, kq);
});

test('nenXuLyLai: chưa có dòng log ⇒ xử lý', () => {
  assert.equal(nenXuLyLai(null), true);
  assert.equal(nenXuLyLai(undefined), true);
  assert.equal(nenXuLyLai(''), true);
});
