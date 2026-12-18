// src/validators/khachsan/checkinKSValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  formatDateOnly,
  previousDateOnly,
  nextDateOnly,
} = require('../../shared/utils/dateOnly');
const {
  validateLeTanQuery,
  validateCheckinBody,
  validateKhachBody,
  validateCheckoutBody,
  validateDonViParam,
} = require('./checkinKSValidator');

const homNay = formatDateOnly(new Date());

/** Ngày cách hôm nay `soNgay` ngày (âm để lùi). */
function ngayCong(soNgay) {
  const buoc = soNgay >= 0 ? nextDateOnly : previousDateOnly;
  let ketQua = homNay;
  for (let i = 0; i < Math.abs(soNgay); i += 1) ketQua = buoc(ketQua);
  return ketQua;
}

function batLoi422(fn) {
  assert.throws(fn, (error) => {
    assert.equal(error.status, 422);
    assert.equal(error.code, 'VALIDATION_ERROR');
    return true;
  });
}

test('validateLeTanQuery: mặc định ngày do service lấy hôm nay, trang 1, 20 dòng', () => {
  const ketQua = validateLeTanQuery({});
  assert.equal(ketQua.ngay, null);
  assert.equal(ketQua.page, 1);
  assert.equal(ketQua.pageSize, 20);
  assert.equal(ketQua.limit, 20);
  assert.equal(ketQua.offset, 0);
  assert.equal(ketQua.kg_ma, null);
  assert.equal(ketQua.trang_thai, null);
  assert.equal(ketQua.tre_gio, false);
  assert.equal(ketQua.q, '');
});

test('validateLeTanQuery: cửa sổ hôm qua .. hôm nay + 30 (CI_SO_NGAY_TRUOC/SAU)', () => {
  assert.equal(validateLeTanQuery({ ngay: homNay }).ngay, homNay);
  assert.equal(validateLeTanQuery({ ngay: ngayCong(-1) }).ngay, ngayCong(-1));
  assert.equal(validateLeTanQuery({ ngay: ngayCong(30) }).ngay, ngayCong(30));

  batLoi422(() => validateLeTanQuery({ ngay: ngayCong(-2) }));
  batLoi422(() => validateLeTanQuery({ ngay: ngayCong(31) }));
});

test('validateLeTanQuery: ngày sai định dạng ⇒ 422', () => {
  batLoi422(() => validateLeTanQuery({ ngay: '18/12/2026' }));
  batLoi422(() => validateLeTanQuery({ ngay: '2026-02-30' }));
});

test('validateLeTanQuery: trạng thái lạ ⇒ 422, hợp lệ giữ nguyên', () => {
  for (const trangThai of ['DANG_O', 'CHO_NHAN', 'QUA_GIO', 'GIU_CHO', 'DA_TRA']) {
    assert.equal(validateLeTanQuery({ trang_thai: trangThai }).trang_thai, trangThai);
  }
  batLoi422(() => validateLeTanQuery({ trang_thai: 'TRONG' }));
  batLoi422(() => validateLeTanQuery({ trang_thai: 'da_nhan' }));
});

test('validateLeTanQuery: tre_gio chỉ nhận cờ đúng/sai (CI-18)', () => {
  assert.equal(validateLeTanQuery({ tre_gio: '1' }).tre_gio, true);
  assert.equal(validateLeTanQuery({ tre_gio: 'true' }).tre_gio, true);
  assert.equal(validateLeTanQuery({ tre_gio: '0' }).tre_gio, false);
  batLoi422(() => validateLeTanQuery({ tre_gio: 'co' }));
});

test('validateLeTanQuery: khung giờ, tìm kiếm và phân trang', () => {
  const ketQua = validateLeTanQuery({
    kg_ma: 'KG00000007',
    q: 'AA.104',
    page: '3',
    pageSize: '50',
  });
  assert.equal(ketQua.kg_ma, 'KG00000007');
  assert.equal(ketQua.q, 'AA.104');
  assert.equal(ketQua.page, 3);
  assert.equal(ketQua.pageSize, 50);
  assert.equal(ketQua.offset, 100);

  assert.equal(validateLeTanQuery({ pageSize: '500' }).pageSize, 100);
});

test('validateLeTanQuery: mã khung giờ sai hoặc từ khoá quá dài ⇒ 422', () => {
  batLoi422(() => validateLeTanQuery({ kg_ma: 'KG 07' }));
  batLoi422(() => validateLeTanQuery({ kg_ma: 'KG000000071' }));
  batLoi422(() => validateLeTanQuery({ q: 'x'.repeat(51) }));
});

/** Một khách lưu trú hợp lệ; đổi vài trường bằng `patch` (CI-21). */
function khachMau(patch = {}) {
  return {
    hoTen: 'Nguyễn Văn A',
    loaiGiayTo: 'CCCD',
    soGiayTo: '123456789012',
    ngaySinh: '1990-01-01',
    gioiTinh: 'NAM',
    quocTich: 'Việt Nam',
    queQuan: 'Cần Thơ',
    thuongTru: 'Ninh Kiều, Cần Thơ',
    ...patch,
  };
}

test('validateCheckinBody: mỗi suất khai khách, soKhach suy ra = số khách (CI-21)', () => {
  const ketQua = validateCheckinBody({
    suat: [
      {
        donVi: 2,
        khach: [khachMau(), khachMau({ hoTen: 'Trần Thị B', soGiayTo: '123456789013' })],
      },
    ],
  });

  assert.equal(ketQua.ghiChu, null);
  assert.equal(ketQua.suat.length, 1);
  assert.equal(ketQua.suat[0].donVi, 2);
  assert.equal(ketQua.suat[0].soKhach, 2);
  assert.equal(ketQua.suat[0].khach[1].hoTen, 'Trần Thị B');
});

test('validateCheckinBody: nhận cả snake_case, mặc định loại giấy tờ + quốc tịch', () => {
  const ketQua = validateCheckinBody({
    suat: [
      {
        don_vi: 3,
        khach: [
          {
            ho_ten: 'Trần Thị B',
            so_giay_to: 'B1234567',
            ngay_sinh: '1995-05-05',
            gioi_tinh: 'nu',
            que_quan: 'Hà Nội',
            thuong_tru: 'Ba Đình, Hà Nội',
            loai_giay_to: 'hochieu',
          },
        ],
      },
    ],
    ghi_chu: '  Khách tới muộn  ',
  });

  assert.equal(ketQua.ghiChu, 'Khách tới muộn');
  assert.equal(ketQua.suat[0].donVi, 3);
  assert.equal(ketQua.suat[0].khach[0].loaiGiayTo, 'HOCHIEU');
  assert.equal(ketQua.suat[0].khach[0].gioiTinh, 'NU');
  assert.equal(ketQua.suat[0].khach[0].quocTich, 'Việt Nam');
});

test('validateCheckinBody: suất không khai khách, quá 20 suất hoặc trùng suất ⇒ 422', () => {
  batLoi422(() => validateCheckinBody({}));
  batLoi422(() => validateCheckinBody({ suat: [] }));
  batLoi422(() => validateCheckinBody({ suat: [{ donVi: 1 }] }));
  batLoi422(() => validateCheckinBody({ suat: [{ donVi: 1, khach: [] }] }));

  const quaNhieu = Array.from({ length: 21 }, (_, i) => ({
    donVi: i + 1,
    khach: [khachMau({ soGiayTo: String(100000000000 + i) })],
  }));
  batLoi422(() => validateCheckinBody({ suat: quaNhieu }));

  batLoi422(() =>
    validateCheckinBody({
      suat: [
        { donVi: 1, khach: [khachMau()] },
        { donVi: 1, khach: [khachMau()] },
      ],
    })
  );
});

test('validateCheckinBody: quá 20 khách trong một suất ⇒ 422', () => {
  const khach = Array.from({ length: 21 }, (_, i) =>
    khachMau({ soGiayTo: String(100000000000 + i) })
  );
  batLoi422(() => validateCheckinBody({ suat: [{ donVi: 1, khach }] }));
});

test('validateCheckinBody: thiếu trường bắt buộc của khách ⇒ 422 (CI-21)', () => {
  for (const thieu of ['hoTen', 'soGiayTo', 'ngaySinh', 'gioiTinh', 'queQuan', 'thuongTru']) {
    const khach = khachMau();
    delete khach[thieu];
    batLoi422(() => validateCheckinBody({ suat: [{ donVi: 1, khach: [khach] }] }));
  }
});

test('validateCheckinBody: sai giấy tờ, giới tính, ngày sinh, độ dài ⇒ 422 (CI-21)', () => {
  const loi = (patch) =>
    batLoi422(() =>
      validateCheckinBody({ suat: [{ donVi: 1, khach: [khachMau(patch)] }] })
    );

  loi({ loaiGiayTo: 'CMND' });
  loi({ gioiTinh: 'KHONG' });
  loi({ ngaySinh: '1990-13-01' });
  loi({ ngaySinh: '2999-01-01' });
  loi({ soGiayTo: '12345' });
  loi({ loaiGiayTo: 'HOCHIEU', soGiayTo: 'A1' });
  loi({ loaiGiayTo: 'KHAC', soGiayTo: 'AB' });
  loi({ hoTen: 'x'.repeat(51) });
  loi({ queQuan: 'x'.repeat(201) });
  loi({ thuongTru: 'x'.repeat(201) });
  loi({ quocTich: 'x'.repeat(51) });
});

test('validateCheckinBody: trùng số giấy tờ trong cùng suất ⇒ 422 (CI-22)', () => {
  batLoi422(() =>
    validateCheckinBody({
      suat: [{ donVi: 1, khach: [khachMau(), khachMau({ hoTen: 'Người khác' })] }],
    })
  );
});

test('validateCheckinBody: thiếu suất hoặc suất không hợp lệ ⇒ 422', () => {
  batLoi422(() => validateCheckinBody({ suat: [{ khach: [khachMau()] }] }));
  batLoi422(() => validateCheckinBody({ suat: [{ donVi: 0, khach: [khachMau()] }] }));
  batLoi422(() => validateCheckinBody({ suat: [{ donVi: '1a', khach: [khachMau()] }] }));
});

test('validateCheckinBody: ghi chú quá 500 ký tự ⇒ 422 (CI_GHI_CHU_TOI_DA)', () => {
  batLoi422(() =>
    validateCheckinBody({
      suat: [{ donVi: 1, khach: [khachMau()] }],
      ghiChu: 'x'.repeat(501),
    })
  );
  assert.equal(
    validateCheckinBody({
      suat: [{ donVi: 1, khach: [khachMau()] }],
      ghiChu: 'x'.repeat(500),
    }).ghiChu.length,
    500
  );
});

test('validateKhachBody: thay cả danh sách khách của một suất (CI-24)', () => {
  const ketQua = validateKhachBody({
    khach: [khachMau(), khachMau({ hoTen: 'Trần Thị B', soGiayTo: '123456789013' })],
  });
  assert.equal(ketQua.khach.length, 2);
  assert.equal(ketQua.khach[0].hoTen, 'Nguyễn Văn A');
});

test('validateKhachBody: rỗng, quá 20 khách, trùng số giấy tờ ⇒ 422', () => {
  batLoi422(() => validateKhachBody({}));
  batLoi422(() => validateKhachBody({ khach: [] }));

  const quaNhieu = Array.from({ length: 21 }, (_, i) =>
    khachMau({ soGiayTo: String(100000000000 + i) })
  );
  batLoi422(() => validateKhachBody({ khach: quaNhieu }));

  batLoi422(() => validateKhachBody({ khach: [khachMau(), khachMau()] }));
});

test('validateDonViParam: số nguyên ≥ 1, còn lại ⇒ 422', () => {
  assert.equal(validateDonViParam('2'), 2);
  assert.equal(validateDonViParam(7), 7);

  for (const raw of ['0', '-1', '1.5', 'abc', '', undefined, null]) {
    batLoi422(() => validateDonViParam(raw));
  }
});

test('validateCheckoutBody: một/nhiều suất + ghi chú, nhận cả snake_case', () => {
  assert.deepEqual(validateCheckoutBody({ suat: [{ donVi: 2 }] }), {
    suat: [{ donVi: 2 }],
    ghiChu: null,
  });

  const ketQua = validateCheckoutBody({
    suat: [{ donVi: 1 }, { don_vi: 3 }],
    ghi_chu: '  Trả sớm  ',
  });
  assert.deepEqual(ketQua.suat, [{ donVi: 1 }, { donVi: 3 }]);
  assert.equal(ketQua.ghiChu, 'Trả sớm');
});

test('validateCheckoutBody: thiếu suất, quá 20 suất, trùng suất ⇒ 422', () => {
  batLoi422(() => validateCheckoutBody({}));
  batLoi422(() => validateCheckoutBody({ suat: [] }));

  const quaNhieu = Array.from({ length: 21 }, (_, i) => ({ donVi: i + 1 }));
  batLoi422(() => validateCheckoutBody({ suat: quaNhieu }));

  batLoi422(() => validateCheckoutBody({ suat: [{ donVi: 1 }, { donVi: 1 }] }));
  batLoi422(() => validateCheckoutBody({ suat: [{ donVi: 0 }] }));
  batLoi422(() => validateCheckoutBody({ suat: [{ soKhach: 2 }] }));
});

test('validateCheckoutBody: ghi chú quá 500 ký tự ⇒ 422 (CI_GHI_CHU_TOI_DA)', () => {
  batLoi422(() =>
    validateCheckoutBody({ suat: [{ donVi: 1 }], ghiChu: 'x'.repeat(501) })
  );
});
