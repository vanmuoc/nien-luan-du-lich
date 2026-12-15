// src/shared/utils/tienNghiCongKhai.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { groupTienNghi } = require('./tienNghiCongKhai');

/** Một dòng `tiennghi_phong` + `tien_nghi` rút gọn. */
const row = (over = {}) => ({
  tn_ma: 'TNP020',
  tn_ten: 'Ban công / Cửa sổ Panorama',
  tn_mota: 'Không gian ngắm cảnh quan bên ngoài phòng',
  pha_ma: 'PHA1',
  pha_link: '/uploads/tiennghi_phong/a.jpg',
  pha_mota: null,
  pha_anhchinh: true,
  pha_sothutu: 1,
  ...over,
});

test('rỗng ⇒ mảng rỗng', () => {
  assert.deepEqual(groupTienNghi([]), []);
  assert.deepEqual(groupTienNghi(), []);
});

test('một tiện nghi nhiều ảnh ⇒ một mục, giữ thứ tự ảnh', () => {
  const ketQua = groupTienNghi([
    row({ pha_ma: 'PHA1', pha_link: '/uploads/tiennghi_phong/a.jpg', pha_anhchinh: true }),
    row({ pha_ma: 'PHA2', pha_link: '/uploads/tiennghi_phong/b.jpg', pha_anhchinh: false }),
    row({ pha_ma: 'PHA3', pha_link: '/uploads/tiennghi_phong/c.jpg', pha_anhchinh: false }),
  ]);

  assert.equal(ketQua.length, 1);
  assert.equal(ketQua[0].tn_ma, 'TNP020');
  assert.equal(ketQua[0].anh, '/uploads/tiennghi_phong/a.jpg');
  assert.deepEqual(
    ketQua[0].anh_list.map((anh) => anh.link),
    [
      '/uploads/tiennghi_phong/a.jpg',
      '/uploads/tiennghi_phong/b.jpg',
      '/uploads/tiennghi_phong/c.jpg',
    ]
  );
  assert.equal(ketQua[0].anh_list[0].anhchinh, true);
  assert.equal(ketQua[0].anh_list[1].anhchinh, false);
});

test('tiện nghi không có ảnh ⇒ anh null, anh_list rỗng', () => {
  const ketQua = groupTienNghi([
    row({ tn_ma: 'TNP001', tn_ten: 'Wi-Fi', pha_ma: 'PHA0', pha_link: null, pha_anhchinh: false }),
  ]);

  assert.equal(ketQua.length, 1);
  assert.equal(ketQua[0].anh, null);
  assert.deepEqual(ketQua[0].anh_list, []);
});

test('giữ thứ tự tiện nghi theo lần xuất hiện đầu tiên', () => {
  const ketQua = groupTienNghi([
    row({ tn_ma: 'TNP001', tn_ten: 'Wi-Fi', pha_link: null }),
    row({ tn_ma: 'TNP020', pha_link: '/uploads/tiennghi_phong/a.jpg' }),
    row({ tn_ma: 'TNP016', tn_ten: 'Tủ lạnh', pha_link: null }),
  ]);

  assert.deepEqual(ketQua.map((item) => item.tn_ma), ['TNP001', 'TNP020', 'TNP016']);
});

test('bỏ ảnh trùng đường dẫn và ảnh rỗng', () => {
  const ketQua = groupTienNghi([
    row({ pha_ma: 'PHA1', pha_link: '/uploads/tiennghi_phong/a.jpg' }),
    row({ pha_ma: 'PHA2', pha_link: '  /uploads/tiennghi_phong/a.jpg  ' }),
    row({ pha_ma: 'PHA3', pha_link: '   ' }),
    row({ pha_ma: 'PHA4', pha_link: '/uploads/tiennghi_phong/b.jpg' }),
  ]);

  assert.deepEqual(
    ketQua[0].anh_list.map((anh) => anh.link),
    ['/uploads/tiennghi_phong/a.jpg', '/uploads/tiennghi_phong/b.jpg']
  );
});

test('bỏ qua dòng không có tn_ma', () => {
  assert.deepEqual(groupTienNghi([row({ tn_ma: null }), row({ tn_ma: '' })]), []);
});
