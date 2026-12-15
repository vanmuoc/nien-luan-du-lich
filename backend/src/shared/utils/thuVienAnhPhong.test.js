// src/shared/utils/thuVienAnhPhong.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { gopThuVienAnhPhong, gomThuVienTheoPhong } = require('./thuVienAnhPhong');

test('thư viện ảnh: ảnh phòng đứng trước, ảnh tiện nghi sau kèm nhãn', () => {
  const ketQua = gopThuVienAnhPhong({
    anhPhong: [
      { haphong_link: '/a.jpg', haphong_mota: 'Mặt trước', haphong_anhchinh: true },
      { haphong_link: '/b.jpg', haphong_mota: null, haphong_anhchinh: false },
    ],
    tienNghi: [
      {
        tn_ten: 'Wifi',
        anh_list: [{ link: '/tn-1.jpg', mota: null, anhchinh: true }],
      },
    ],
  });

  assert.deepEqual(ketQua, [
    { link: '/a.jpg', mota: 'Mặt trước', anhchinh: true, nhan: '' },
    { link: '/b.jpg', mota: null, anhchinh: false, nhan: '' },
    { link: '/tn-1.jpg', mota: null, anhchinh: true, nhan: 'Tiện nghi: Wifi' },
  ]);
});

test('thư viện ảnh: bỏ ảnh trùng đường dẫn, giữ lần xuất hiện đầu tiên', () => {
  const ketQua = gopThuVienAnhPhong({
    anhPhong: [
      { haphong_link: '/a.jpg', haphong_anhchinh: true },
      { haphong_link: '/a.jpg', haphong_anhchinh: false },
    ],
    tienNghi: [
      { tn_ten: 'Wifi', anh_list: [{ link: '/a.jpg' }, { link: '/tn-1.jpg' }] },
      { tn_ten: 'TV', anh_list: [{ link: '/tn-1.jpg' }] },
    ],
  });

  assert.deepEqual(
    ketQua.map((anh) => anh.link),
    ['/a.jpg', '/tn-1.jpg']
  );
  assert.equal(ketQua[0].nhan, '');
  assert.equal(ketQua[1].nhan, 'Tiện nghi: Wifi');
});

test('thư viện ảnh: bỏ link rỗng, khoảng trắng và giá trị không phải chuỗi', () => {
  const ketQua = gopThuVienAnhPhong({
    anhPhong: [
      { haphong_link: null },
      { haphong_link: '   ' },
      { haphong_link: 123 },
      { haphong_link: '  /a.jpg  ' },
    ],
    tienNghi: [{ tn_ten: 'Wifi', anh_list: [{ link: '' }, { link: '/tn-1.jpg' }] }],
  });

  assert.deepEqual(
    ketQua.map((anh) => anh.link),
    ['/a.jpg', '/tn-1.jpg']
  );
});

test('thư viện ảnh: thiếu dữ liệu ⇒ mảng rỗng; tiện nghi không tên vẫn có nhãn', () => {
  assert.deepEqual(gopThuVienAnhPhong(), []);
  assert.deepEqual(gopThuVienAnhPhong({ anhPhong: null, tienNghi: null }), []);

  const ketQua = gopThuVienAnhPhong({
    tienNghi: [{ tn_ten: null, anh_list: [{ link: '/tn.jpg' }] }],
  });
  assert.equal(ketQua[0].nhan, 'Tiện nghi: Không tên');
});

test('thư viện ảnh: giữ đủ ảnh của nhiều tiện nghi theo thứ tự', () => {
  const ketQua = gopThuVienAnhPhong({
    tienNghi: [
      { tn_ten: 'Wifi', anh_list: [{ link: '/w1.jpg' }, { link: '/w2.jpg' }] },
      { tn_ten: 'TV', anh_list: [{ link: '/tv1.jpg' }] },
    ],
  });

  assert.deepEqual(
    ketQua.map((anh) => anh.nhan),
    ['Tiện nghi: Wifi', 'Tiện nghi: Wifi', 'Tiện nghi: TV']
  );
});

test('thư viện theo trang: tách đúng ảnh từng phòng, gộp tiện nghi nhiều ảnh một mục', () => {
  const thuVien = gomThuVienTheoPhong({
    anhPhongRows: [
      { phong_ma: 'P1', haphong_link: '/p1-a.jpg', haphong_anhchinh: true },
      { phong_ma: 'P1', haphong_link: '/p1-b.jpg', haphong_anhchinh: false },
      { phong_ma: 'P2', haphong_link: '/p2-a.jpg', haphong_anhchinh: true },
    ],
    tienNghiRows: [
      { phong_ma: 'P1', tn_ma: 'TNP01', tn_ten: 'Wifi', pha_link: '/p1-w1.jpg', pha_anhchinh: true },
      { phong_ma: 'P1', tn_ma: 'TNP01', tn_ten: 'Wifi', pha_link: '/p1-w2.jpg' },
      { phong_ma: 'P3', tn_ma: 'TNP02', tn_ten: 'TV', pha_link: '/p3-tv.jpg' },
    ],
  });

  assert.deepEqual([...thuVien.keys()].sort(), ['P1', 'P2', 'P3']);
  assert.deepEqual(
    thuVien.get('P1').map((anh) => anh.link),
    ['/p1-a.jpg', '/p1-b.jpg', '/p1-w1.jpg', '/p1-w2.jpg']
  );
  assert.equal(thuVien.get('P1')[2].nhan, 'Tiện nghi: Wifi');
  assert.equal(thuVien.get('P1')[2].anhchinh, true);
  assert.equal(thuVien.get('P1')[3].anhchinh, false);

  // P2 chỉ có ảnh phòng, P3 chỉ có ảnh tiện nghi — vẫn có thư viện riêng.
  assert.deepEqual(
    thuVien.get('P2').map((anh) => anh.link),
    ['/p2-a.jpg']
  );
  assert.deepEqual(
    thuVien.get('P3').map((anh) => anh.link),
    ['/p3-tv.jpg']
  );
});

test('thư viện theo trang: phòng không có ảnh không có trong Map; đầu vào rỗng ⇒ Map rỗng', () => {
  assert.equal(gomThuVienTheoPhong().size, 0);
  assert.equal(gomThuVienTheoPhong({ anhPhongRows: null, tienNghiRows: null }).size, 0);

  const thuVien = gomThuVienTheoPhong({
    anhPhongRows: [{ phong_ma: 'P1', haphong_link: '   ' }],
    tienNghiRows: [{ phong_ma: 'P1', tn_ma: 'TNP01', tn_ten: 'Wifi', pha_link: '' }],
  });
  assert.equal(thuVien.has('P1'), false);
});

test('thư viện theo trang: bỏ ảnh trùng giữa ảnh phòng và ảnh tiện nghi', () => {
  const thuVien = gomThuVienTheoPhong({
    anhPhongRows: [{ phong_ma: 'P1', haphong_link: '/a.jpg', haphong_anhchinh: true }],
    tienNghiRows: [
      { phong_ma: 'P1', tn_ma: 'TNP01', tn_ten: 'Wifi', pha_link: '/a.jpg' },
      { phong_ma: 'P1', tn_ma: 'TNP01', tn_ten: 'Wifi', pha_link: '/w.jpg' },
    ],
  });

  assert.deepEqual(
    thuVien.get('P1').map((anh) => anh.link),
    ['/a.jpg', '/w.jpg']
  );
  assert.equal(thuVien.get('P1')[0].nhan, '');
});
