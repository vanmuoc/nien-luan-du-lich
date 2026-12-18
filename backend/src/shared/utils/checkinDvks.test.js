// src/shared/utils/checkinDvks.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  gioHienThi,
  moTaKhungGio,
  soLuotConLai,
  lyDoKhoaDichVu,
  moTaMocGio,
} = require('./checkinDvks');
const {
  TRANG_THAI_DICH_VU,
  LY_DO_KHOA_DICH_VU,
} = require('../constants/checkinDvks');

test('gioHienThi: time của PostgreSQL va Date deu ra HH:MM', () => {
  assert.equal(gioHienThi('08:30:00'), '08:30');
  assert.equal(gioHienThi('23:00'), '23:00');
  assert.equal(gioHienThi(null), '');
  assert.equal(gioHienThi(new Date(2026, 11, 18, 7, 5)), '07:05');
});

test('moTaKhungGio: du hai dau moi hien khung, thieu mot dau thi gach ngang', () => {
  assert.equal(moTaKhungGio('08:30:00', '23:00:00'), '08:30–23:00');
  assert.equal(moTaKhungGio(null, '23:00:00'), '—');
  assert.equal(moTaKhungGio('08:30:00', null), '—');
});

test('soLuotConLai: khong am, chiu duoc du lieu thieu', () => {
  assert.equal(soLuotConLai(3, 1), 2);
  assert.equal(soLuotConLai(1, 1), 0);
  assert.equal(soLuotConLai(1, 5), 0);
  assert.equal(soLuotConLai(undefined, 1), 0);
  assert.equal(soLuotConLai(2, 'x'), 2);
});

test('lyDoKhoaDichVu: da dung du thi bao DA_DUNG du con trong gio', () => {
  const ngay = '2026-12-18';
  const batDau = new Date(2026, 11, 18, 8, 30);
  const ketThuc = new Date(2026, 11, 18, 23, 0);

  assert.equal(
    lyDoKhoaDichVu({
      trang_thai: TRANG_THAI_DICH_VU.DA_DUNG,
      ngay,
      hom_nay: ngay,
      bat_dau: batDau,
      ket_thuc: ketThuc,
      bay_gio: new Date(2026, 11, 18, 12, 0),
    }),
    LY_DO_KHOA_DICH_VU.DA_DUNG
  );
});

test('lyDoKhoaDichVu: khac ngay / chua toi gio / qua gio / dang trong gio', () => {
  const batDau = new Date(2026, 11, 18, 8, 30);
  const ketThuc = new Date(2026, 11, 18, 23, 0);
  const goc = {
    trang_thai: TRANG_THAI_DICH_VU.DANG_DUNG,
    ngay: '2026-12-18',
    hom_nay: '2026-12-18',
    bat_dau: batDau,
    ket_thuc: ketThuc,
  };

  assert.equal(
    lyDoKhoaDichVu({ ...goc, ngay: '2026-12-19', bay_gio: new Date(2026, 11, 18, 12, 0) }),
    LY_DO_KHOA_DICH_VU.KHAC_NGAY
  );
  assert.equal(
    lyDoKhoaDichVu({ ...goc, bay_gio: new Date(2026, 11, 18, 8, 0) }),
    LY_DO_KHOA_DICH_VU.CHUA_TOI
  );
  assert.equal(
    lyDoKhoaDichVu({ ...goc, bay_gio: new Date(2026, 11, 18, 23, 0) }),
    LY_DO_KHOA_DICH_VU.QUA_GIO
  );
  assert.equal(
    lyDoKhoaDichVu({ ...goc, bay_gio: new Date(2026, 11, 18, 12, 0) }),
    null
  );
});

test('moTaMocGio: Date/time deu ra HH:MM, thieu thi gach ngang', () => {
  assert.equal(moTaMocGio(new Date(2026, 11, 18, 23, 0)), '23:00');
  assert.equal(moTaMocGio('08:30:00'), '08:30');
  assert.equal(moTaMocGio(null), '—');
});
