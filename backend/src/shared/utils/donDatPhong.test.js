// src/shared/utils/donDatPhong.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { toDonChiTiet } = require('./donDatPhong');

/** Hoá đơn tối thiểu của HD00000002 (Vinpearl Nha Trang Bay) để kiểm map chi tiết. */
function fixture(congKhai = true) {
  return {
    dau: {
      hdks_ma: 'HD00000002',
      hdks_thoidiemlaphd: '2026-12-18T10:38:36.567Z',
      ks_ma: 'KS0000001',
      ks_ten: 'Vinpearl Resort Spa Nha Trang Bay',
      hdks_tenkhach: 'Luu Van Muoc',
      hdks_sdt: '0798239093',
      hdks_email: 'muocb230376@student.ctu.edu.vn',
      hdks_ghichu: null,
      hdks_tongtienphong: '379500.00',
      hdks_tongtiendichvu: '0.00',
      hdks_tongtienthanhtoan: '379500.00',
      hdks_trangthai_tt: 'DA_THANH_TOAN',
      hdks_hanthanhtoan: null,
      hdks_phisan: '34500.00',
      ttd_ma: 'TTD01',
      ttd_ten: 'Đã đặt',
    },
    phongRows: [
      {
        phong_ma: 'P0000076',
        phong_ten: 'Biệt Thự 3 Phòng Ngủ Hướng Đồi',
        phong_so: null,
        cong_khai: congKhai,
        kg_ma: 'KG00000001',
        kg_ten: 'Qua Đêm',
        ngay: '2026-12-18',
        so_luong: '1',
        dongia: '379500.00',
        giathue: '345000.00',
        thanh_tien: '379500.00',
      },
    ],
    dvRows: [],
    lichSu: [],
  };
}

test('toDonChiTiet: bản khách sạn trả cong_khai, tên phòng và giá KS nhận', () => {
  const don = toDonChiTiet(fixture(true), { anThongTinNoiBo: false });

  assert.equal(don.phong[0].cong_khai, true);
  assert.equal(don.phong[0].phong_ten, 'Biệt Thự 3 Phòng Ngủ Hướng Đồi');
  assert.equal(don.phong[0].giathue, 345000);
  assert.equal(don.phi_san, 34500);
  assert.deepEqual(don.phongVatLy, []);
});

test('toDonChiTiet: phòng chưa duyệt công khai ⇒ cong_khai = false', () => {
  const don = toDonChiTiet(fixture(false), { anThongTinNoiBo: false });
  assert.equal(don.phong[0].cong_khai, false);
});

test('toDonChiTiet: bản khách thấy tên phòng + cờ công khai, vẫn ẩn số phòng/giá KS nhận', () => {
  const don = toDonChiTiet(fixture(true), { anThongTinNoiBo: true });

  assert.equal(don.phong[0].phong_ten, 'Biệt Thự 3 Phòng Ngủ Hướng Đồi');
  assert.equal(don.phong[0].cong_khai, true);
  assert.equal('phong_so' in don.phong[0], false);
  assert.equal('giathue' in don.phong[0], false);
  assert.equal('phi_san' in don, false);
  assert.equal('phongVatLy' in don, false);
});

test('toDonChiTiet: bản khách giữ cờ công khai = false để FE không tạo link 404', () => {
  const don = toDonChiTiet(fixture(false), { anThongTinNoiBo: true });
  assert.equal(don.phong[0].cong_khai, false);
});
