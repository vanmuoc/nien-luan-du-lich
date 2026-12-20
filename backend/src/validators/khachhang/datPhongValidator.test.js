// src/validators/khachhang/datPhongValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { formatDateOnly, nextDateOnly } = require('../../shared/utils/dateOnly');
const {
  validateTaoDon,
  validateHdksMa,
  validateDonCuaToiQuery,
  validateDonCuaKhachSanQuery,
} = require('./datPhongValidator');

const HOM_NAY = formatDateOnly();
const NGAY_MAI = nextDateOnly(HOM_NAY);

/** Ngày cách hôm nay `soNgay` ngày. */
function congNgay(soNgay) {
  let ngay = HOM_NAY;
  for (let i = 0; i < soNgay; i += 1) ngay = nextDateOnly(ngay);
  return ngay;
}

const BODY = {
  phong_ma: 'P0000140',
  phong: [{ ngay: NGAY_MAI, kg_ma: 'KG00000003' }],
  dichVu: [{ dvks_ma: 'DVS0000002', ngay: NGAY_MAI, soLuong: 2 }],
  tenKhach: 'Nguyễn Văn A',
  sdt: '0912345678',
  email: 'a@example.com',
  ghiChu: 'Đến muộn',
};

/** Lỗi 422 + danh sách trường sai. */
function batLoi422(fn) {
  assert.throws(fn, (error) => {
    assert.equal(error.status, 422);
    assert.equal(error.code, 'VALIDATION_ERROR');
    assert.ok(Array.isArray(error.errors) && error.errors.length > 0);
    return true;
  });
}

test('validateTaoDon: body hợp lệ ⇒ chuẩn hoá, soLuong phòng mặc định 1', () => {
  const ketQua = validateTaoDon({ ...BODY, phong: [{ ngay: NGAY_MAI, kg_ma: 'KG00000003' }] });
  assert.equal(ketQua.phong_ma, 'P0000140');
  assert.deepEqual(ketQua.phong, [{ ngay: NGAY_MAI, kg_ma: 'KG00000003', soLuong: 1 }]);
  assert.deepEqual(ketQua.dichVu, [{ dvks_ma: 'DVS0000002', ngay: NGAY_MAI, soLuong: 2 }]);
  assert.equal(ketQua.email, 'a@example.com');
});

test('validateTaoDon: email/ghi chú rỗng ⇒ null, dichVu rỗng ⇒ mảng rỗng', () => {
  const ketQua = validateTaoDon({ ...BODY, email: '', ghiChu: '   ', dichVu: [] });
  assert.equal(ketQua.email, null);
  assert.equal(ketQua.ghiChu, null);
  assert.deepEqual(ketQua.dichVu, []);
});

test('validateTaoDon: trùng cặp ngày + khung giờ ⇒ 422', () => {
  batLoi422(() =>
    validateTaoDon({
      ...BODY,
      phong: [
        { ngay: NGAY_MAI, kg_ma: 'KG00000003' },
        { ngay: NGAY_MAI, kg_ma: 'KG00000003' },
      ],
    })
  );
});

test('validateTaoDon: trùng cặp dịch vụ + ngày ⇒ 422', () => {
  batLoi422(() =>
    validateTaoDon({
      ...BODY,
      dichVu: [
        { dvks_ma: 'DVS0000002', ngay: NGAY_MAI, soLuong: 1 },
        { dvks_ma: 'DVS0000002', ngay: NGAY_MAI, soLuong: 3 },
      ],
    })
  );
});

test('validateTaoDon: ngày trước hôm nay / quá 60 ngày ⇒ 422', () => {
  batLoi422(() =>
    validateTaoDon({ ...BODY, phong: [{ ngay: '2020-01-01', kg_ma: 'KG00000003' }] })
  );
  batLoi422(() =>
    validateTaoDon({ ...BODY, phong: [{ ngay: congNgay(61), kg_ma: 'KG00000003' }] })
  );
});

test('validateTaoDon: mã phòng/khung giờ sai định dạng ⇒ 422', () => {
  batLoi422(() => validateTaoDon({ ...BODY, phong_ma: 'P0000140; DROP TABLE phong' }));
  batLoi422(() =>
    validateTaoDon({ ...BODY, phong: [{ ngay: NGAY_MAI, kg_ma: 'KG 3' }] })
  );
});

test('validateTaoDon: thiếu số điện thoại / email sai ⇒ 422', () => {
  batLoi422(() => validateTaoDon({ ...BODY, sdt: '' }));
  batLoi422(() => validateTaoDon({ ...BODY, email: 'khong-phai-email' }));
});

test('validateTaoDon: thiếu phòng hoặc quá 30 dòng ⇒ 422', () => {
  batLoi422(() => validateTaoDon({ ...BODY, phong: [] }));

  const nhieuDong = Array.from({ length: 31 }, (_, index) => ({
    ngay: nextDateOnly(congNgay(index)),
    kg_ma: 'KG00000003',
  }));
  batLoi422(() => validateTaoDon({ ...BODY, phong: nhieuDong }));
});

test('validateTaoDon: soLuong ngoài khoảng ⇒ 422', () => {
  // 99 phòng/ô vẫn hợp lệ về hình thức — trần bán thật do service kẹp theo tồn (L3).
  const ketQua = validateTaoDon({
    ...BODY,
    phong: [{ ngay: NGAY_MAI, kg_ma: 'KG00000003', soLuong: 99 }],
  });
  assert.equal(ketQua.phong[0].soLuong, 99);

  // Quá trần kỹ thuật chống input rác ⇒ 422.
  batLoi422(() =>
    validateTaoDon({ ...BODY, phong: [{ ngay: NGAY_MAI, kg_ma: 'KG00000003', soLuong: 1001 }] })
  );
  batLoi422(() =>
    validateTaoDon({ ...BODY, phong: [{ ngay: NGAY_MAI, kg_ma: 'KG00000003', soLuong: 0 }] })
  );
  batLoi422(() =>
    validateTaoDon({ ...BODY, dichVu: [{ dvks_ma: 'DVS0000002', ngay: NGAY_MAI, soLuong: 0 }] })
  );
});

test('validateHdksMa: mã hợp lệ giữ nguyên, mã sai ⇒ 422', () => {
  assert.equal(validateHdksMa(' HD00000001 '), 'HD00000001');
  batLoi422(() => validateHdksMa('HD-0001'));
  batLoi422(() => validateHdksMa(''));
});

test('validateDonCuaKhachSanQuery: phân trang kẹp 1..100, q/ttd chuẩn hoá', () => {
  const ketQua = validateDonCuaKhachSanQuery({ page: '2', pageSize: '500', q: ' HD ', ttd: 'TTD01' });
  assert.equal(ketQua.page, 2);
  assert.equal(ketQua.pageSize, 100);
  assert.equal(ketQua.q, 'HD');
  assert.equal(ketQua.ttd, 'TTD01');

  const rong = validateDonCuaKhachSanQuery({});
  assert.equal(rong.page, 1);
  assert.equal(rong.pageSize, 20);
  assert.equal(rong.q, null);
  assert.equal(rong.ttd, null);
});

test('validateDonCuaKhachSanQuery: q quá dài / ttd sai ⇒ 422', () => {
  batLoi422(() => validateDonCuaKhachSanQuery({ q: 'x'.repeat(51) }));
  batLoi422(() => validateDonCuaKhachSanQuery({ ttd: 'TTD 01' }));
});

test('validateDonCuaToiQuery: phân trang + lọc ttd (DH-06)', () => {
  const ketQua = validateDonCuaToiQuery({ page: '2', pageSize: '500', ttd: ' TTD03 ' });
  assert.equal(ketQua.page, 2);
  assert.equal(ketQua.pageSize, 100);
  assert.equal(ketQua.ttd, 'TTD03');

  const rong = validateDonCuaToiQuery({});
  assert.equal(rong.page, 1);
  assert.equal(rong.pageSize, 20);
  assert.equal(rong.ttd, null);

  batLoi422(() => validateDonCuaToiQuery({ ttd: 'TTD 03' }));
});
