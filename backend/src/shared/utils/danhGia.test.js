// src/shared/utils/danhGia.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  daThanhToan,
  daQuaNgay,
  ngayTraDon,
  ngayDungDichVu,
  ngayDungMuonNhat,
  daTraPhong,
  daTraHetPhong,
  coTheDanhGiaPhong,
  coTheDanhGiaDichVu,
  coTheDanhGiaTieuChi,
  docSao,
  chuanHoaLoaiTieuChi,
  nhanTieuChi,
  mocThoiDiem,
  khoaAnh,
  tenKhachCongKhai,
} = require('./danhGia');

const HOM_NAY = '2026-12-16';

test('daThanhToan: chỉ đúng trạng thái DA_THANH_TOAN', () => {
  assert.equal(daThanhToan('DA_THANH_TOAN'), true);
  assert.equal(daThanhToan('CHUA_THANH_TOAN'), false);
  assert.equal(daThanhToan(null), false);
});

test('daQuaNgay: hôm nay chưa tính là đã qua', () => {
  assert.equal(daQuaNgay('2026-12-15', HOM_NAY), true);
  assert.equal(daQuaNgay('2026-12-16', HOM_NAY), false);
  assert.equal(daQuaNgay('2026-12-17', HOM_NAY), false);
  assert.equal(daQuaNgay(null, HOM_NAY), false);
});

test('ngayTraDon: lấy ngày lớn nhất trong các dòng phòng', () => {
  assert.equal(
    ngayTraDon([{ ngay: '2026-12-19' }, { ngay: '2026-12-24' }, { ngay: '2026-12-20' }]),
    '2026-12-24'
  );
  assert.equal(ngayTraDon([]), null);
  assert.equal(ngayTraDon(undefined), null);
});

test('ngayDungDichVu: lấy ngày muộn nhất của đúng dịch vụ', () => {
  const rows = [
    { dvks_ma: 'DVS0000001', ngay: '2026-12-17' },
    { dvks_ma: 'DVS0000001', ngay: '2026-12-19' },
    { dvks_ma: 'DVS0000002', ngay: '2026-12-25' },
  ];
  assert.equal(ngayDungDichVu(rows, 'DVS0000001'), '2026-12-19');
  assert.equal(ngayDungDichVu(rows, 'DVS0000009'), null);
});

test('ngayDungMuonNhat: gộp phòng + dịch vụ, đơn rỗng ⇒ null', () => {
  const phong = [{ ngay: '2026-12-19' }, { ngay: '2026-12-20' }];
  const dv = [{ ngay: '2026-12-18' }, { ngay: '2026-12-22' }];
  assert.equal(ngayDungMuonNhat(phong, dv), '2026-12-22');
  assert.equal(ngayDungMuonNhat(phong, []), '2026-12-20');
  assert.equal(ngayDungMuonNhat([], []), null);
});

test('coTheDanhGiaPhong: cần đã thanh toán và (đã trả phòng HOẶC ngày trả đã qua)', () => {
  assert.equal(coTheDanhGiaPhong('DA_THANH_TOAN', '2026-12-15', HOM_NAY), true);
  assert.equal(coTheDanhGiaPhong('CHUA_THANH_TOAN', '2026-12-15', HOM_NAY), false);
  assert.equal(coTheDanhGiaPhong('DA_THANH_TOAN', '2026-12-16', HOM_NAY), false);
  // Trả phòng sớm trong ngày ⇒ mở đánh giá ngay (DG-01).
  assert.equal(coTheDanhGiaPhong('DA_THANH_TOAN', '2026-12-16', HOM_NAY, true), true);
  assert.equal(coTheDanhGiaPhong('CHUA_THANH_TOAN', '2026-12-16', HOM_NAY, true), false);
});

test('coTheDanhGiaDichVu: cần đã thanh toán và (cả đơn đã trả HOẶC ngày dùng đã qua)', () => {
  assert.equal(coTheDanhGiaDichVu('DA_THANH_TOAN', '2026-12-15', HOM_NAY), true);
  assert.equal(coTheDanhGiaDichVu('CHUA_THANH_TOAN', '2026-12-15', HOM_NAY), false);
  assert.equal(coTheDanhGiaDichVu('DA_THANH_TOAN', '2026-12-18', HOM_NAY), false);
  assert.equal(coTheDanhGiaDichVu('DA_THANH_TOAN', '2026-12-18', HOM_NAY, true), true);
});

test('coTheDanhGiaTieuChi: cần đã thanh toán và MỌI ngày dùng đã qua (DG-16)', () => {
  const phong = [{ ngay: '2026-12-10' }];
  const dv = [{ ngay: '2026-12-17' }];
  assert.equal(coTheDanhGiaTieuChi('DA_THANH_TOAN', phong, [], HOM_NAY), true);
  assert.equal(coTheDanhGiaTieuChi('DA_THANH_TOAN', [], dv, HOM_NAY), false);
  assert.equal(coTheDanhGiaTieuChi('CHUA_THANH_TOAN', phong, [], HOM_NAY), false);
  assert.equal(coTheDanhGiaTieuChi('DA_THANH_TOAN', [], [], HOM_NAY), false);
  // Trả hết phòng ⇒ mở ngay trong ngày.
  assert.equal(coTheDanhGiaTieuChi('DA_THANH_TOAN', [], dv, HOM_NAY, true), true);
});

test('daTraPhong: chỉ true khi suất đã có giờ trả', () => {
  assert.equal(daTraPhong({ cko_luc: '2026-12-18 09:00' }), true);
  assert.equal(daTraPhong({ cko_luc: null }), false);
  assert.equal(daTraPhong(null), false);
});

test('daTraHetPhong: chỉ đúng khi MỌI phòng vật lý của đơn đã trả phòng', () => {
  const phong = [{ phong_ma: 'P1' }, { phong_ma: 'P1' }, { phong_ma: 'P2' }];
  assert.equal(daTraHetPhong(phong, []), false);
  assert.equal(daTraHetPhong(phong, [{ phong_ma: 'P1', cko_luc: '2026-12-18 09:00' }]), false);
  assert.equal(
    daTraHetPhong(phong, [
      { phong_ma: 'P1', cko_luc: '2026-12-18 09:00' },
      { phong_ma: 'P2', cko_luc: '2026-12-18 10:00' },
    ]),
    true
  );
  // Dòng nhận phòng chưa trả thì không tính.
  assert.equal(
    daTraHetPhong(phong, [
      { phong_ma: 'P1', cko_luc: '2026-12-18 09:00' },
      { phong_ma: 'P2', cko_luc: null },
    ]),
    false
  );
  assert.equal(daTraHetPhong([], [{ phong_ma: 'P1', cko_luc: '2026-12-18 09:00' }]), false);
});

test('docSao: chỉ nhận số nguyên 1..5', () => {
  assert.equal(docSao(1), 1);
  assert.equal(docSao('5'), 5);
  assert.equal(docSao(0), null);
  assert.equal(docSao(6), null);
  assert.equal(docSao(4.5), null);
  assert.equal(docSao(null), null);
});

test('chuanHoaLoaiTieuChi: chỉ nhận vesinh/phucvu, chuẩn hoá chữ hoa', () => {
  assert.equal(chuanHoaLoaiTieuChi('vesinh'), 'VESINH');
  assert.equal(chuanHoaLoaiTieuChi(' PhucVu '), 'PHUCVU');
  assert.equal(chuanHoaLoaiTieuChi('sachse'), null);
  assert.equal(chuanHoaLoaiTieuChi(null), null);
});

test('nhanTieuChi: nhãn hiển thị của hai tiêu chí', () => {
  assert.equal(nhanTieuChi('VESINH'), 'Vệ sinh');
  assert.equal(nhanTieuChi('PHUCVU'), 'Phục vụ');
  assert.equal(nhanTieuChi('KHAC'), null);
});

test('khoaAnh: tiêu chí không dùng thời điểm, phòng/dịch vụ thì có', () => {
  const moc = mocThoiDiem('2026-12-20 09:12:00');
  assert.equal(
    khoaAnh('phong', 'HD0000003', 'P0000140', '2026-12-20 09:12:00'),
    `phong|HD0000003|P0000140|${moc}`
  );
  assert.equal(khoaAnh('vesinh', 'HD0000003', 'VESINH', '2026-12-20 09:12:00'), 'vesinh|HD0000003|VESINH|');
});

test('mocThoiDiem: chuỗi sai ⇒ chuỗi rỗng', () => {
  assert.equal(mocThoiDiem('2026-12-20T09:12:00.000Z'), '2026-12-20T09:12:00.000Z');
  assert.equal(mocThoiDiem('khong-phai-ngay'), '');
  assert.equal(mocThoiDiem(null), '');
});

test('tenKhachCongKhai: giữ họ tên đầy đủ, chuẩn hoá khoảng trắng', () => {
  assert.equal(tenKhachCongKhai('Nguyễn Văn An'), 'Nguyễn Văn An');
  assert.equal(tenKhachCongKhai('  Luu   Van  Muoc  '), 'Luu Van Muoc');
  assert.equal(tenKhachCongKhai(''), 'Khách');
  assert.equal(tenKhachCongKhai(null), 'Khách');
});
