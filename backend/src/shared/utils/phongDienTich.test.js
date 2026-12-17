// src/shared/utils/phongDienTich.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { mapPhongDienTich } = require('./phongDienTich');

test('phongDienTich: numeric dạng chuỗi đổi sang number', () => {
  assert.deepEqual(mapPhongDienTich({ phong_ma: 'P1', phong_dientich: '42.7' }), {
    phong_ma: 'P1',
    phong_dientich: 42.7,
  });
  assert.equal(mapPhongDienTich({ phong_dientich: '50.0' }).phong_dientich, 50);
});

test('phongDienTich: null giữ null, thiếu cột thì trả nguyên object', () => {
  assert.deepEqual(mapPhongDienTich({ phong_ma: 'P1', phong_dientich: null }), {
    phong_ma: 'P1',
    phong_dientich: null,
  });

  const khongCoCot = { phong_ma: 'P1' };
  assert.equal(mapPhongDienTich(khongCoCot), khongCoCot);
  assert.equal(mapPhongDienTich(null), null);
});
