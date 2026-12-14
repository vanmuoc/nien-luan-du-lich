// src/shared/utils/phongCompleteness.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  ROOM_REQUIREMENTS,
  missingRoomInfo,
} = require('./phongCompleteness');

const DU_HO_SO = {
  dmp_ma: 'DMP0000001',
  ndv_ma: 'NDV_2537',
  lp_ma: 'SUP',
  soTienNghi: 2,
  soAnh: 1,
  soGia: 3,
};

test('ROOM_REQUIREMENTS có đúng 6 mục theo thứ tự hiển thị', () => {
  assert.deepEqual(
    ROOM_REQUIREMENTS.map((item) => item.code),
    ['danh_muc_phong', 'nganh_dich_vu', 'loai_phong', 'tien_nghi', 'hinh_anh', 'bang_gia']
  );
});

test('phòng đủ hồ sơ trả mảng rỗng', () => {
  assert.deepEqual(missingRoomInfo(DU_HO_SO), []);
});

test('thiếu cả 6 mục trả đủ 6 mục theo thứ tự', () => {
  const thieu = missingRoomInfo({});
  assert.equal(thieu.length, 6);
  assert.equal(thieu[0].label, 'Danh mục phòng');
  assert.equal(thieu[5].label, 'Bảng giá');
});

test('thiếu đúng một mục thì chỉ trả mục đó', () => {
  const thieu = missingRoomInfo({ ...DU_HO_SO, soGia: 0 });
  assert.deepEqual(thieu.map((item) => item.code), ['bang_gia']);
  assert.equal(thieu[0].field, 'bang_gia');
});

test('mã rỗng/null/undefined đều tính là thiếu', () => {
  const thieu = missingRoomInfo({
    ...DU_HO_SO,
    dmp_ma: '',
    ndv_ma: null,
    lp_ma: undefined,
  });
  assert.deepEqual(
    thieu.map((item) => item.code),
    ['danh_muc_phong', 'nganh_dich_vu', 'loai_phong']
  );
});

test('tiện nghi/ảnh/giá phải lớn hơn 0 (0, chuỗi số, âm)', () => {
  assert.deepEqual(
    missingRoomInfo({ ...DU_HO_SO, soTienNghi: '2', soAnh: '1', soGia: '3' }),
    []
  );

  const thieu = missingRoomInfo({
    ...DU_HO_SO,
    soTienNghi: 0,
    soAnh: -1,
    soGia: null,
  });
  assert.deepEqual(
    thieu.map((item) => item.code),
    ['tien_nghi', 'hinh_anh', 'bang_gia']
  );
});
