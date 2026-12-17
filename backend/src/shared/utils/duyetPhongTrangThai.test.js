// src/shared/utils/duyetPhongTrangThai.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { TTDP, phaiDuyetLai, phaiDuyetLaiKhiSuaTienNghi, choPhepGuiDuyet } = require('./duyetPhongTrangThai');

test('duyetPhongTrangThai: mã trạng thái khớp trang_thai_duyet_phong', () => {
  assert.deepEqual({ ...TTDP }, {
    CHUA_GUI: 'TTDP01',
    CHO_DUYET: 'TTDP02',
    DA_DUYET: 'TTDP03',
    DINH_CHI: 'TTDP04',
  });
});

test('duyetPhongTrangThai: chỉ Đã duyệt mới phải duyệt lại khi sửa dữ liệu bán', () => {
  assert.equal(phaiDuyetLai(TTDP.DA_DUYET), true);

  assert.equal(phaiDuyetLai(TTDP.CHUA_GUI), false);
  assert.equal(phaiDuyetLai(TTDP.CHO_DUYET), false);
  assert.equal(phaiDuyetLai(TTDP.DINH_CHI), false);
});

test('duyetPhongTrangThai: không có dòng trạng thái hoặc mã lạ thì không ghi', () => {
  assert.equal(phaiDuyetLai(null), false);
  assert.equal(phaiDuyetLai(undefined), false);
  assert.equal(phaiDuyetLai(''), false);
  assert.equal(phaiDuyetLai('TTDP99'), false);
});

test('duyetPhongTrangThai: tên cũ giữ nguyên hành vi', () => {
  assert.equal(phaiDuyetLaiKhiSuaTienNghi, phaiDuyetLai);
  assert.equal(phaiDuyetLaiKhiSuaTienNghi(TTDP.DA_DUYET), true);
  assert.equal(phaiDuyetLaiKhiSuaTienNghi(TTDP.CHUA_GUI), false);
});

test('duyetPhongTrangThai: gửi duyệt nhận Chưa gửi duyệt, Bị đình chỉ và trạng thái rỗng', () => {
  assert.equal(choPhepGuiDuyet(null), true);
  assert.equal(choPhepGuiDuyet(undefined), true);
  assert.equal(choPhepGuiDuyet(''), true);
  assert.equal(choPhepGuiDuyet(TTDP.CHUA_GUI), true);
  assert.equal(choPhepGuiDuyet(TTDP.DINH_CHI), true);

  assert.equal(choPhepGuiDuyet(TTDP.CHO_DUYET), false);
  assert.equal(choPhepGuiDuyet(TTDP.DA_DUYET), false);
  assert.equal(choPhepGuiDuyet('TTDP99'), false);
});
