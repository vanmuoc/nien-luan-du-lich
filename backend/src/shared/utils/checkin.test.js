// src/shared/utils/checkin.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  mocKhungGio,
  chongNhau,
  canhBaoThoiGian,
  toKhachItem,
  gomPhongVatLy,
} = require('./checkin');

test('mocKhungGio: khung trong ngày giữ nguyên ngày', () => {
  const moc = mocKhungGio('2026-12-18', '06:30', '08:30');
  assert.equal(moc.quaDem, false);
  assert.equal(moc.batDau.getDate(), 18);
  assert.equal(moc.batDau.getHours(), 6);
  assert.equal(moc.batDau.getMinutes(), 30);
  assert.equal(moc.ketThuc.getDate(), 18);
  assert.equal(moc.ketThuc.getHours(), 8);
});

test('mocKhungGio: khung qua đêm đẩy giờ ra sang ngày kế tiếp', () => {
  const moc = mocKhungGio('2026-12-18', '18:00', '06:00');
  assert.equal(moc.quaDem, true);
  assert.equal(moc.ketThuc.getDate(), 19);
  assert.equal(moc.ketThuc.getHours(), 6);
});

test('mocKhungGio: giờ bằng nhau là 24 giờ (qua đêm) - cùng quy ước TON-08', () => {
  const moc = mocKhungGio('2026-12-18', '08:00', '08:00');
  assert.equal(moc.quaDem, true);
  assert.equal(moc.ketThuc.getDate(), 19);
});

test('mocKhungGio: thiếu hoặc sai giờ ⇒ null', () => {
  for (const [ngay, vao, ra] of [
    [null, '06:30', '08:30'],
    ['2026-12-18', null, '08:30'],
    ['2026-12-18', '06:30', '25:00'],
    ['18/12/2026', '06:30', '08:30'],
  ]) {
    assert.equal(mocKhungGio(ngay, vao, ra), null);
  }
});

test('chongNhau: khoảng nửa mở - chạm mép không tính trùng (CI-05)', () => {
  const a = mocKhungGio('2026-12-18', '06:30', '08:30');
  const keTiep = mocKhungGio('2026-12-18', '08:30', '10:30');
  const truocDo = mocKhungGio('2026-12-18', '04:30', '06:30');
  const giao = mocKhungGio('2026-12-18', '08:00', '09:00');

  assert.equal(chongNhau(a, keTiep), false);
  assert.equal(chongNhau(a, truocDo), false);
  assert.equal(chongNhau(a, giao), true);
  assert.equal(chongNhau(giao, a), true);
});

test('chongNhau: khung qua đêm giao với khung sáng hôm sau', () => {
  const dem = mocKhungGio('2026-12-18', '18:00', '06:00');
  const sangSom = mocKhungGio('2026-12-19', '05:00', '07:00');
  const sangMuon = mocKhungGio('2026-12-19', '06:00', '08:00');

  assert.equal(chongNhau(dem, sangSom), true);
  assert.equal(chongNhau(dem, sangMuon), false);
});

test('chongNhau: thiếu đầu mút ⇒ không kết luận trùng', () => {
  assert.equal(chongNhau(null, mocKhungGio('2026-12-18', '06:30', '08:30')), false);
});

test('canhBaoThoiGian: tới sớm trả số phút sớm, không trả quá giờ', () => {
  const bayGio = new Date(2026, 11, 18, 6, 0, 0);
  const batDau = new Date(2026, 11, 18, 6, 30, 0);
  assert.deepEqual(canhBaoThoiGian({ batDau, bayGio }), { som_gio: 30, qua_gio: null });
});

test('canhBaoThoiGian: quá ngưỡng 30 phút mới báo quá giờ (CI-07)', () => {
  const batDau = new Date(2026, 11, 18, 6, 30, 0);

  assert.equal(
    canhBaoThoiGian({ batDau, bayGio: new Date(2026, 11, 18, 6, 40, 0) }).qua_gio,
    null
  );
  assert.equal(
    canhBaoThoiGian({ batDau, bayGio: new Date(2026, 11, 18, 6, 30, 0) }).qua_gio,
    null
  );
  assert.equal(
    canhBaoThoiGian({ batDau, bayGio: new Date(2026, 11, 18, 7, 15, 0) }).qua_gio,
    45
  );
});

test('canhBaoThoiGian: thiếu mốc hoặc mốc sai ⇒ không cảnh báo', () => {
  assert.deepEqual(canhBaoThoiGian({ batDau: null }), { som_gio: null, qua_gio: null });
  assert.deepEqual(canhBaoThoiGian({ batDau: 'không-phải-giờ' }), {
    som_gio: null,
    qua_gio: null,
  });
});

test('gomPhongVatLy: gom mọi khung giờ của cùng một suất, kèm nhận phòng', () => {
  const luc = new Date(2026, 11, 18, 7, 2, 0);
  const rows = [
    {
      pdd_donvi: 1,
      phong_ma: 'P0000045',
      phong_so: 'AA.104',
      ban_ten: 'Studio Hướng Biển',
      phong_succhua: 2,
      kg_ma: 'KG00000007',
      kg_ten: 'Sáng 1',
      ngay: '2026-12-18',
      gio_vao: '06:30',
      gio_ra: '08:30',
      qua_dem: false,
      cki_luc: luc,
      cki_so_khach: 2,
      cki_ghi_chu: 'Khách tới muộn',
    },
    {
      pdd_donvi: 1,
      phong_ma: 'P0000045',
      phong_so: 'AA.104',
      ban_ten: 'Studio Hướng Biển',
      phong_succhua: 2,
      kg_ma: 'KG00000009',
      kg_ten: 'Trưa',
      ngay: '2026-12-19',
      gio_vao: '11:30',
      gio_ra: '13:30',
      qua_dem: false,
      cki_luc: luc,
      cki_so_khach: 2,
      cki_ghi_chu: 'Khách tới muộn',
    },
    {
      pdd_donvi: 2,
      phong_ma: 'P0000046',
      phong_so: 'AA.105',
      ban_ten: 'Studio Hướng Biển',
      phong_succhua: 4,
      kg_ma: 'KG00000007',
      kg_ten: 'Sáng 1',
      ngay: '2026-12-18',
      gio_vao: '06:30',
      gio_ra: '08:30',
      qua_dem: false,
      cki_luc: null,
      cki_so_khach: null,
      cki_ghi_chu: null,
    },
  ];

  const suat = gomPhongVatLy(rows);
  assert.equal(suat.length, 2);

  assert.deepEqual(suat[0], {
    don_vi: 1,
    phong_ma: 'P0000045',
    phong_so: 'AA.104',
    phong_ten: 'Studio Hướng Biển',
    phong_succhua: 2,
    khung_gio: [
      {
        kg_ma: 'KG00000007',
        kg_ten: 'Sáng 1',
        ngay: '2026-12-18',
        gio_vao: '06:30',
        gio_ra: '08:30',
        qua_dem: false,
      },
      {
        kg_ma: 'KG00000009',
        kg_ten: 'Trưa',
        ngay: '2026-12-19',
        gio_vao: '11:30',
        gio_ra: '13:30',
        qua_dem: false,
      },
    ],
    checkin: { luc, so_khach: 2, ghi_chu: 'Khách tới muộn' },
    checkout: null,
    khach: [],
  });

  assert.equal(suat[1].don_vi, 2);
  assert.equal(suat[1].checkin, null);
  assert.equal(suat[1].checkout, null);
  assert.deepEqual(suat[1].khach, []);
});

test('gomPhongVatLy: ghi trả phòng trên đúng suất đã trả (CI-13)', () => {
  const lucVao = new Date(2026, 11, 18, 7, 2, 0);
  const lucRa = new Date(2026, 11, 18, 8, 10, 0);
  const rows = [
    {
      pdd_donvi: 1,
      phong_ma: 'P0000045',
      kg_ma: 'KG00000007',
      ngay: '2026-12-18',
      gio_vao: '06:30',
      gio_ra: '08:30',
      cki_luc: lucVao,
      cki_so_khach: 2,
      cki_ghi_chu: null,
      cko_luc: lucRa,
      cko_ghi_chu: 'Trả sớm',
    },
    {
      pdd_donvi: 2,
      phong_ma: 'P0000046',
      kg_ma: 'KG00000007',
      ngay: '2026-12-18',
      gio_vao: '06:30',
      gio_ra: '08:30',
      cki_luc: lucVao,
      cki_so_khach: 1,
      cki_ghi_chu: null,
      cko_luc: null,
      cko_ghi_chu: null,
    },
  ];

  const suat = gomPhongVatLy(rows);
  assert.deepEqual(suat[0].checkout, { luc: lucRa, ghi_chu: 'Trả sớm' });
  assert.equal(suat[1].checkout, null);
});

test('gomPhongVatLy: bỏ dòng không có số suất', () => {
  assert.deepEqual(gomPhongVatLy([{ pdd_donvi: null }, {}]), []);
  assert.deepEqual(gomPhongVatLy(), []);
});

test('toKhachItem: dòng checkin_khach → payload camel-less đúng hợp đồng (CI-21)', () => {
  assert.deepEqual(
    toKhachItem({
      ckk_stt: '2',
      ckk_hoten: 'Trần Thị B',
      ckk_loaigiayto: 'HOCHIEU',
      ckk_sogiayto: 'B1234567',
      ckk_ngaysinh: '1995-05-05',
      ckk_gioitinh: 'NU',
      ckk_quoctich: 'Việt Nam',
      ckk_quequan: 'Hà Nội',
      ckk_thuongtru: 'Ba Đình, Hà Nội',
    }),
    {
      stt: 2,
      ho_ten: 'Trần Thị B',
      loai_giay_to: 'HOCHIEU',
      so_giay_to: 'B1234567',
      ngay_sinh: '1995-05-05',
      gioi_tinh: 'NU',
      quoc_tich: 'Việt Nam',
      que_quan: 'Hà Nội',
      thuong_tru: 'Ba Đình, Hà Nội',
    }
  );
});

test('gomPhongVatLy: gắn khách vào đúng suất, giữ thứ tự ckk_stt (CI-21)', () => {
  const rows = [
    { pdd_donvi: 1, phong_ma: 'P0000045', kg_ma: 'KG00000007', ngay: '2026-12-18' },
    { pdd_donvi: 2, phong_ma: 'P0000046', kg_ma: 'KG00000007', ngay: '2026-12-18' },
  ];
  const khachRows = [
    { pdd_donvi: 1, ckk_stt: 1, ckk_hoten: 'Nguyễn Văn A', ckk_sogiayto: '222222222222' },
    { pdd_donvi: 2, ckk_stt: 1, ckk_hoten: 'Lê Văn C', ckk_sogiayto: '111111111111' },
    { pdd_donvi: 2, ckk_stt: 2, ckk_hoten: 'Phạm Thị D', ckk_sogiayto: '333333333333' },
  ];

  const suat = gomPhongVatLy(rows, khachRows);
  assert.deepEqual(
    suat.map((item) => item.khach.map((nguoi) => nguoi.ho_ten)),
    [
      ['Nguyễn Văn A'],
      ['Lê Văn C', 'Phạm Thị D'],
    ]
  );
  assert.equal(suat[0].khach[0].stt, 1);
});

test('gomPhongVatLy: khách của suất không có trong đơn thì bỏ qua', () => {
  const suat = gomPhongVatLy(
    [{ pdd_donvi: 1, phong_ma: 'P0000045', kg_ma: 'KG00000007', ngay: '2026-12-18' }],
    [{ pdd_donvi: 9, ckk_stt: 1, ckk_hoten: 'Mồ côi' }]
  );
  assert.deepEqual(suat[0].khach, []);
});
