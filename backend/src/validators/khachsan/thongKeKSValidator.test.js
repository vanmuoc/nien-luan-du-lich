// src/validators/khachsan/thongKeKSValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateDoanhThuTongQuanQuery,
  validateDoanhThuThoiGianQuery,
  validateDoanhThuNhomQuery,
} = require('./thongKeKSValidator');
const { formatDateOnly } = require('../../shared/utils/dateOnly');

function batLoi422(fn) {
  assert.throws(fn, (error) => {
    assert.equal(error.status, 422);
    assert.equal(error.code, 'VALIDATION_ERROR');
    return true;
  });
}

test('tổng quan: mặc định tháng hiện tại, khách sạn nhận, đã thanh toán', () => {
  const ketQua = validateDoanhThuTongQuanQuery({});
  assert.equal(ketQua.cheDo, 'ks_nhan');
  assert.equal(ketQua.trangThai, 'da_tt');
  assert.match(ketQua.tuNgay, /^\d{4}-\d{2}-01$/);
  assert.equal(ketQua.denNgay, formatDateOnly(new Date()));
});

test('tổng quan: nhận khoảng ngày và cách tính hợp lệ', () => {
  const ketQua = validateDoanhThuTongQuanQuery({
    tuNgay: '2026-12-01',
    denNgay: '2026-12-31',
    cheDo: 'khach_tra',
    trangThai: 'tat_ca',
  });
  assert.equal(ketQua.tuNgay, '2026-12-01');
  assert.equal(ketQua.denNgay, '2026-12-31');
  assert.equal(ketQua.cheDo, 'khach_tra');
  assert.equal(ketQua.trangThai, 'tat_ca');
});

test('tổng quan: thiếu đến ngày thì lấy hôm nay; thiếu từ ngày thì đầu tháng', () => {
  const chiTu = validateDoanhThuTongQuanQuery({ tuNgay: '2026-11-05' });
  assert.equal(chiTu.tuNgay, '2026-11-05');
  assert.equal(chiTu.denNgay, formatDateOnly(new Date()));

  const chiDen = validateDoanhThuTongQuanQuery({ denNgay: '2026-11-30' });
  assert.equal(chiDen.tuNgay, '2026-11-01');
  assert.equal(chiDen.denNgay, '2026-11-30');
});

test('tổng quan: ngày sai, khoảng ngược, cách tính/trạng thái lạ → 422', () => {
  batLoi422(() => validateDoanhThuTongQuanQuery({ tuNgay: '2026-02-30' }));
  batLoi422(() =>
    validateDoanhThuTongQuanQuery({ tuNgay: '2026-12-31', denNgay: '2026-12-01' })
  );
  batLoi422(() => validateDoanhThuTongQuanQuery({ cheDo: 'sai' }));
  batLoi422(() => validateDoanhThuTongQuanQuery({ trangThai: 'sai' }));
});

test('cách tính: 2 giá trị, alias cũ `sau_phi` = `ks_nhan` (không trừ phí lần hai)', () => {
  assert.equal(validateDoanhThuTongQuanQuery({ cheDo: 'khach_san_nhan' }).cheDo, 'ks_nhan');
  assert.equal(validateDoanhThuTongQuanQuery({ cheDo: 'sau_phi' }).cheDo, 'ks_nhan');
  assert.equal(validateDoanhThuTongQuanQuery({ cheDo: 'khach_tra' }).cheDo, 'khach_tra');
  batLoi422(() => validateDoanhThuTongQuanQuery({ cheDo: 'thuc_nhan' }));
});

test('theo thời gian: mặc định nhóm ngày + phân trang', () => {
  const ketQua = validateDoanhThuThoiGianQuery({});
  assert.equal(ketQua.nhom, 'ngay');
  assert.equal(ketQua.page, 1);
  assert.equal(ketQua.pageSize, 20);
  assert.equal(ketQua.limit, 20);
  assert.equal(ketQua.offset, 0);
});

test('theo thời gian: nhận tháng/năm, kẹp pageSize', () => {
  const thang = validateDoanhThuThoiGianQuery({ nhom: 'thang', page: '2', pageSize: '500' });
  assert.equal(thang.nhom, 'thang');
  assert.equal(thang.page, 2);
  assert.equal(thang.pageSize, 100);
  assert.equal(thang.offset, 100);

  assert.equal(validateDoanhThuThoiGianQuery({ nhom: 'nam' }).nhom, 'nam');
  batLoi422(() => validateDoanhThuThoiGianQuery({ nhom: 'quy' }));
});

test('theo nhóm: 7 nhóm hợp lệ (thêm `khach_san` cho màn sàn)', () => {
  for (const nhom of [
    'khach_san',
    'khu',
    'danh_muc_phong',
    'loai_phong',
    'phong',
    'danh_muc_dich_vu',
    'dich_vu',
  ]) {
    assert.equal(validateDoanhThuNhomQuery({ nhom }).nhom, nhom);
  }
  batLoi422(() => validateDoanhThuNhomQuery({ nhom: 'sao' }));
});
