// src/shared/utils/phongTheoDanhMuc.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { NHAN_PHONG_KHAC, gomPhongTheoDanhMuc } = require('./phongTheoDanhMuc');

const danhMucMau = [
  { dmp_ma: 'DMP0000001', dmp_ten: 'Giường đôi có view', so_phong: 2 },
  { dmp_ma: 'DMP0000002', dmp_ten: 'Giường đơn', so_phong: 1 },
];

test('gom phòng theo danh mục: giữ thứ tự danh mục và đúng phòng trong từng khối', () => {
  const ketQua = gomPhongTheoDanhMuc(danhMucMau, [
    { phong_ma: 'P1', dmp_ma: 'DMP0000001' },
    { phong_ma: 'P2', dmp_ma: 'DMP0000002' },
    { phong_ma: 'P3', dmp_ma: 'DMP0000001' },
  ]);

  assert.deepEqual(
    ketQua.map((item) => [item.dmp_ma, item.phong.map((row) => row.phong_ma)]),
    [
      ['DMP0000001', ['P1', 'P3']],
      ['DMP0000002', ['P2']],
    ]
  );
});

test('gom phòng theo danh mục: danh mục không có phòng công khai bị bỏ', () => {
  const ketQua = gomPhongTheoDanhMuc(danhMucMau, [{ phong_ma: 'P1', dmp_ma: 'DMP0000002' }]);

  assert.equal(ketQua.length, 1);
  assert.equal(ketQua[0].dmp_ma, 'DMP0000002');
});

test('gom phòng theo danh mục: phòng không có danh mục vào khối “Phòng khác” ở cuối', () => {
  const ketQua = gomPhongTheoDanhMuc(
    danhMucMau,
    [
      { phong_ma: 'P1', dmp_ma: null },
      { phong_ma: 'P2', dmp_ma: 'DMP0000001' },
    ],
    7
  );

  assert.equal(ketQua.length, 2);
  assert.equal(ketQua[1].dmp_ten, NHAN_PHONG_KHAC);
  assert.equal(ketQua[1].dmp_ma, null);
  assert.equal(ketQua[1].so_phong, 7);
  assert.deepEqual(
    ketQua[1].phong.map((row) => row.phong_ma),
    ['P1']
  );
});

test('gom phòng theo danh mục: không truyền tổng phòng “khác” thì lấy số phòng đang có', () => {
  const ketQua = gomPhongTheoDanhMuc(danhMucMau, [
    { phong_ma: 'P1', dmp_ma: null },
    { phong_ma: 'P2', dmp_ma: null },
  ]);

  assert.equal(ketQua.length, 1);
  assert.equal(ketQua[0].so_phong, 2);
});

test('gom phòng theo danh mục: danh mục của khách sạn khác cũng vào “Phòng khác”', () => {
  const ketQua = gomPhongTheoDanhMuc(danhMucMau, [
    { phong_ma: 'P1', dmp_ma: 'DMP_KHAC' },
    { phong_ma: 'P2', dmp_ma: 'DMP0000001' },
  ]);

  assert.deepEqual(
    ketQua.map((item) => item.dmp_ma),
    ['DMP0000001', null]
  );
  assert.equal(ketQua[1].phong[0].phong_ma, 'P1');
});

test('gom phòng theo danh mục: so_phong giữ tổng đếm của model, không bị cắt theo số phòng trả về', () => {
  const ketQua = gomPhongTheoDanhMuc(
    [{ dmp_ma: 'DMP0000001', dmp_ten: 'Giường đôi', so_phong: 30 }],
    Array.from({ length: 12 }, (_, index) => ({
      phong_ma: `P${index}`,
      dmp_ma: 'DMP0000001',
    }))
  );

  assert.equal(ketQua[0].phong.length, 12);
  assert.equal(ketQua[0].so_phong, 30);
});

test('gom phòng theo danh mục: không có phòng nào ⇒ mảng rỗng', () => {
  assert.deepEqual(gomPhongTheoDanhMuc(danhMucMau, []), []);
});

test('gom phòng theo danh mục: tham số không phải mảng ⇒ mảng rỗng, không ném lỗi', () => {
  assert.deepEqual(gomPhongTheoDanhMuc(null, undefined), []);
});
