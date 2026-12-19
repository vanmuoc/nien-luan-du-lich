// src/validators/khachsan/phongValidator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validatePageQuery,
  validateBoLocQuery,
  validateListQuery,
  validateCreateBody,
  validateUpdateBody,
  validateBulkGiaQuery,
  validateBulkGiaBody,
} = require('./phongValidator');

test('phong: query mặc định trang 1 / 20 dòng, chiChon = false', () => {
  assert.deepEqual(validatePageQuery({}), {
    page: 1,
    pageSize: 20,
    limit: 20,
    offset: 0,
    q: null,
    khuMa: null,
    tangStt: null,
    dmpMa: null,
    lpMa: null,
    ttdpMa: null,
    ttpMa: null,
    ttpNgay: null,
    daiDien: null,
    chiChon: false,
    gomNhom: false,
  });
});

test('phong: nhận chiChon=true và từ khoá đã trim', () => {
  const result = validatePageQuery({ chiChon: 'true', q: '  gia đình  ', tangStt: '3' });
  assert.equal(result.chiChon, true);
  assert.equal(result.q, 'gia đình');
  assert.equal(result.tangStt, '3');
});

test('phong: chiChon chỉ bật khi đúng true', () => {
  assert.equal(validatePageQuery({ chiChon: true }).chiChon, true);
  assert.equal(validatePageQuery({ chiChon: 'false' }).chiChon, false);
  assert.equal(validatePageQuery({ chiChon: '1' }).chiChon, false);
});

test('phong: gomNhom chỉ bật khi đúng true (phân trang theo mục)', () => {
  assert.equal(validatePageQuery({ gomNhom: true }).gomNhom, true);
  assert.equal(validatePageQuery({ gomNhom: 'true' }).gomNhom, true);
  assert.equal(validatePageQuery({ gomNhom: 'false' }).gomNhom, false);
  assert.equal(validatePageQuery({ gomNhom: '1' }).gomNhom, false);
  assert.equal(validatePageQuery({}).gomNhom, false);
});

test('phong: pageSize bị kẹp tối đa 100 (API-07)', () => {
  const result = validatePageQuery({ pageSize: '500' });
  assert.equal(result.pageSize, 100);
  assert.equal(result.limit, 100);
});

test('phong: tangStt quá 10 ký tự ⇒ 422', () => {
  assert.throws(
    () => validatePageQuery({ tangStt: '12345678901' }),
    (error) =>
      error.status === 422 &&
      error.code === 'VALIDATION_ERROR' &&
      error.errors.some((item) => item.field === 'tangStt')
  );
});

test('phong: từ khoá quá 50 ký tự ⇒ 422', () => {
  assert.throws(
    () => validatePageQuery({ q: 'a'.repeat(51) }),
    (error) => error.status === 422 && error.errors[0].field === 'q'
  );
});

test('phong: thống kê dùng lại validateListQuery, bắt buộc tangStt', () => {
  assert.equal(validateListQuery({ tangStt: 4 }).tangStt, '4');
  assert.throws(
    () => validateListQuery({}),
    (error) =>
      error.status === 422 && error.errors.some((item) => item.field === 'tangStt')
  );
});

test('phong: chế độ tạo hàng loạt đã bỏ ⇒ 422', () => {
  assert.throws(
    () =>
      validateCreateBody({
        mode: 'bulk',
        tang_stt: 'TANG000002',
        ndv_ma: 'NDV_4043',
        phong_ten: 'Deluxe1',
        tien_to: '  Deluxe  ',
        tu_phong: '1',
        den_phong: '4',
        phong_succhua: '2',
      }),
    (error) =>
      error.status === 422 && error.errors.some((item) => item.field === 'mode')
  );
});

test('phong: tạo 1 phòng trim tên và nhận tiện nghi kèm ảnh', () => {
  const result = validateCreateBody({
    mode: 'single',
    tang_stt: 'TANG000002',
    ndv_ma: 'NDV_4043',
    phong_ten: '  Suite Colline  ',
    amenities: [
      { tn_ma: 'TNP020', images: [{ link: '/uploads/a.jpg', anhchinh: true }] },
    ],
  });
  assert.equal(result.phong_ten, 'Suite Colline');
  assert.equal(result.amenities[0].tn_ma, 'TNP020');
  assert.equal(result.amenities[0].images[0].anhchinh, true);
});

test('phong: tạo 1 phòng nhận số phòng riêng, trim; trống ⇒ null', () => {
  const coSo = validateCreateBody({
    mode: 'single',
    tang_stt: 'TANG000002',
    ndv_ma: 'NDV_4043',
    phong_ten: 'Phòng View Biển',
    phong_so: '  AA.110  ',
  });
  assert.equal(coSo.phong_ten, 'Phòng View Biển');
  assert.equal(coSo.phong_so, 'AA.110');

  const trongSo = validateCreateBody({
    mode: 'single',
    tang_stt: 'TANG000002',
    ndv_ma: 'NDV_4043',
    phong_ten: 'Phòng View Biển',
  });
  assert.equal(trongSo.phong_so, null);
});

test('phong: số phòng quá 50 ký tự ⇒ 422 tại phong_so', () => {
  assert.throws(
    () =>
      validateCreateBody({
        mode: 'single',
        tang_stt: 'T1',
        ndv_ma: 'NDV_1',
        phong_ten: 'A',
        phong_so: 'A'.repeat(51),
      }),
    (error) =>
      error.status === 422 &&
      error.errors.some(
        (item) => item.field === 'phong_so' && item.message.includes('50')
      )
  );
});

test('phong: sửa phòng nhận số phòng riêng', () => {
  const result = validateUpdateBody({
    phong_ten: 'Phòng View Biển',
    phong_so: 'AA.110',
    ndv_ma: 'NDV_4043',
  });
  assert.equal(result.phong_so, 'AA.110');
});

test('phong: single/representative thiếu tên ⇒ 422 tại phong_ten', () => {
  for (const mode of ['single', 'representative']) {
    assert.throws(
      () => validateCreateBody({ mode, tang_stt: 'T1', ndv_ma: 'NDV_1', tu_phong: 1, den_phong: 2 }),
      (error) =>
        error.status === 422 &&
        error.code === 'VALIDATION_ERROR' &&
        error.errors.some((item) => item.field === 'phong_ten')
    );
  }
});

test('phong: đại diện nhận tên + dải phòng con', () => {
  const result = validateCreateBody({
    mode: 'representative',
    tang_stt: 'TANG000002',
    ndv_ma: 'NDV_4043',
    phong_ten: 'Family 1',
    tien_to: 'Family',
    tu_phong: 2,
    den_phong: 4,
  });
  assert.equal(result.mode, 'representative');
  assert.equal(result.phong_ten, 'Family 1');
  assert.equal(result.tu_phong, 2);
  assert.equal(result.den_phong, 4);
});

test('phong: đại diện gửi số phòng ⇒ bỏ qua, luôn null', () => {
  const ketQua = validateCreateBody({
    mode: 'representative',
    tang_stt: 'TANG000002',
    ndv_ma: 'NDV_4043',
    phong_ten: 'Family 1',
    phong_so: 'P.101',
    tu_phong: 2,
    den_phong: 4,
  });
  assert.equal(ketQua.phong_so, null);

  // Số dài quá 50 ký tự cũng không sinh lỗi: chế độ đại diện bỏ qua hẳn trường này.
  const soDai = validateCreateBody({
    mode: 'representative',
    tang_stt: 'TANG000002',
    ndv_ma: 'NDV_4043',
    phong_ten: 'Family 2',
    phong_so: 'A'.repeat(51),
    tu_phong: 1,
    den_phong: 2,
  });
  assert.equal(soDai.phong_so, null);
});

test('phong: dải phòng sai hoặc quá 200 ⇒ 422', () => {
  assert.throws(
    () =>
      validateCreateBody({
        mode: 'representative',
        tang_stt: 'T1',
        ndv_ma: 'NDV_1',
        phong_ten: 'Family 1',
        tu_phong: 5,
        den_phong: 4,
      }),
    (error) =>
      error.status === 422 && error.errors.some((item) => item.field === 'tu_phong')
  );

  assert.throws(
    () =>
      validateCreateBody({
        mode: 'representative',
        tang_stt: 'T1',
        ndv_ma: 'NDV_1',
        phong_ten: 'Family 1',
        tu_phong: 1,
        den_phong: 201,
      }),
    (error) =>
      error.status === 422 &&
      error.errors.some(
        (item) => item.field === 'den_phong' && item.message.includes('200')
      )
  );
});

test('phong: tiền tố/hậu tố quá 10 ký tự ⇒ 422', () => {
  assert.throws(
    () =>
      validateCreateBody({
        mode: 'representative',
        tang_stt: 'T1',
        ndv_ma: 'NDV_1',
        phong_ten: 'Family 1',
        tu_phong: 1,
        den_phong: 2,
        tien_to: 'a'.repeat(11),
        hau_to: 'b'.repeat(11),
      }),
    (error) =>
      error.status === 422 &&
      error.errors.some((item) => item.field === 'tien_to') &&
      error.errors.some((item) => item.field === 'hau_to')
  );
});

test('phong: tạo 1 phòng nhận danh sách ảnh phòng kèm mô tả', () => {
  const result = validateCreateBody({
    mode: 'single',
    tang_stt: 'TANG000002',
    ndv_ma: 'NDV_4043',
    phong_ten: 'Suite Colline',
    images: [
      { link: '/uploads/hinhanh_phong/a.jpg', mota: 'View biển', anhchinh: true },
      { link: '/uploads/hinhanh_phong/b.jpg' },
    ],
  });
  assert.equal(result.images.length, 2);
  assert.deepEqual(result.images[0], {
    link: '/uploads/hinhanh_phong/a.jpg',
    mota: 'View biển',
    anhchinh: true,
    sothutu: 0,
  });
  assert.equal(result.images[1].anhchinh, false);
  assert.equal(result.images[1].sothutu, 1);
});

test('phong: ảnh phòng sai đường dẫn, quá 20 ảnh ⇒ 422', () => {
  assert.throws(
    () =>
      validateCreateBody({
        mode: 'single',
        tang_stt: 'T1',
        ndv_ma: 'NDV_1',
        phong_ten: 'A',
        images: [{ link: 'https://example.com/a.jpg' }],
      }),
    (error) => error.errors.some((item) => item.field === 'images[0].link')
  );

  assert.throws(
    () =>
      validateCreateBody({
        mode: 'single',
        tang_stt: 'T1',
        ndv_ma: 'NDV_1',
        phong_ten: 'A',
        images: Array.from({ length: 21 }, () => ({ link: '/uploads/hinhanh_phong/a.jpg' })),
      }),
    (error) => error.errors.some((item) => item.field === 'images')
  );
});

test('phong: tạo đại diện nhận ảnh phòng cho cả nhóm', () => {
  const result = validateCreateBody({
    mode: 'representative',
    tang_stt: 'T1',
    ndv_ma: 'NDV_1',
    phong_ten: 'Family 1',
    tu_phong: 1,
    den_phong: 2,
    images: [
      { link: '/uploads/hinhanh_phong/a.jpg', mota: 'View biển' },
      { link: '/uploads/hinhanh_phong/b.jpg', anhchinh: true },
    ],
  });
  assert.equal(result.images.length, 2);
  assert.deepEqual(result.images[1], {
    link: '/uploads/hinhanh_phong/b.jpg',
    mota: null,
    anhchinh: true,
    sothutu: 1,
  });
});

test('phong: mode lạ ⇒ 422', () => {
  assert.throws(
    () => validateCreateBody({ mode: 'other', tang_stt: 'T1', ndv_ma: 'NDV_1' }),
    (error) =>
      error.status === 422 && error.errors.some((item) => item.field === 'mode')
  );
});

test('phong: query bulk-gia nhận chuỗi phẩy, bỏ mã trùng', () => {
  const result = validateBulkGiaQuery({ phongMas: 'P1, P2,P1' });
  assert.deepEqual(result.phongMas, ['P1', 'P2']);
});

test('phong: query bulk-gia thiếu phòng ⇒ 422', () => {
  assert.throws(
    () => validateBulkGiaQuery({}),
    (error) =>
      error.status === 422 && error.errors.some((item) => item.field === 'phongMas')
  );
});

test('phong: bulk-gia chặn giá ≤ 0 và khung giờ trùng', () => {
  assert.throws(
    () =>
      validateBulkGiaBody({
        phongMas: ['P1'],
        dataArray: [
          { kg_ma: 'KG1', gp_giathue: 0 },
          { kg_ma: 'KG1', gp_giathue: 500000 },
        ],
        ngayApDung: '2026-12-20',
      }),
    (error) =>
      error.status === 422 &&
      error.errors.some((item) => item.field === 'dataArray[0].gp_giathue') &&
      error.errors.some((item) => item.field === 'dataArray[1].kg_ma')
  );
});

test('phong: bulk-gia nhận body hợp lệ', () => {
  const result = validateBulkGiaBody({
    phongMas: ['P1', 'P2'],
    dataArray: [{ kg_ma: 'KG1', gp_giathue: 500000 }],
    ngayApDung: '2026-12-20',
  });
  assert.deepEqual(result.phongMas, ['P1', 'P2']);
  assert.equal(result.dataArray[0].gp_giathue, 500000);
  assert.equal(result.ngayApDung, '2026-12-20');
});

test('phong: nhận diện tích, làm tròn 1 chữ số thập phân', () => {
  const tao = validateCreateBody({
    mode: 'single',
    tang_stt: 'TANG000002',
    ndv_ma: 'NDV_4043',
    phong_ten: 'Phòng View Biển',
    phong_dientich: '42.75',
  });
  assert.equal(tao.phong_dientich, 42.8);

  const sua = validateUpdateBody({
    phong_ten: 'Phòng View Biển',
    ndv_ma: 'NDV_4043',
    phong_dientich: 25,
  });
  assert.equal(sua.phong_dientich, 25);
});

test('phong: bỏ trống diện tích ⇒ null, ngoài 1..9999.9 ⇒ 422', () => {
  const trong = validateCreateBody({
    mode: 'single',
    tang_stt: 'TANG000002',
    ndv_ma: 'NDV_4043',
    phong_ten: 'Phòng Không Diện Tích',
    phong_dientich: '',
  });
  assert.equal(trong.phong_dientich, null);

  for (const value of [0, 10000, 'abc']) {
    assert.throws(
      () =>
        validateUpdateBody({
          phong_ten: 'Phòng Sai Diện Tích',
          ndv_ma: 'NDV_4043',
          phong_dientich: value,
        }),
      (error) =>
        error.status === 422 &&
        error.code === 'VALIDATION_ERROR' &&
        error.errors.some((item) => item.field === 'phong_dientich')
    );
  }
});

test('phong: bộ lọc danh mục, loại phòng, trạng thái và đại diện', () => {
  const result = validatePageQuery({
    dmpMa: ' DMP01 ',
    lpMa: 'STU',
    ttdpMa: 'TTDP03',
    ttpMa: 'TTP01',
    ttpNgay: '2026-12-19',
    daiDien: 'true',
  });
  assert.equal(result.dmpMa, 'DMP01');
  assert.equal(result.lpMa, 'STU');
  assert.equal(result.ttdpMa, 'TTDP03');
  assert.equal(result.ttpMa, 'TTP01');
  assert.equal(result.ttpNgay, '2026-12-19');
  assert.equal(result.daiDien, 'true');
});

test('phong: daiDien chỉ nhận true / false', () => {
  assert.equal(validatePageQuery({ daiDien: 'false' }).daiDien, 'false');
  assert.equal(validatePageQuery({ daiDien: '' }).daiDien, null);
  assert.throws(
    () => validatePageQuery({ daiDien: 'yes' }),
    (error) =>
      error.status === 422 && error.errors.some((item) => item.field === 'daiDien')
  );
});

test('phong: ngày trạng thái hoạt động sai định dạng ⇒ 422', () => {
  assert.throws(
    () => validatePageQuery({ ttpNgay: '19-12-2026' }),
    (error) =>
      error.status === 422 && error.errors.some((item) => item.field === 'ttpNgay')
  );
});

test('phong: query bộ lọc mặc định ngày null, nhận ngày hợp lệ', () => {
  assert.deepEqual(validateBoLocQuery({}), { ngay: null });
  assert.deepEqual(validateBoLocQuery({ ngay: '2026-12-19' }), { ngay: '2026-12-19' });
  assert.throws(
    () => validateBoLocQuery({ ngay: 'abc' }),
    (error) =>
      error.status === 422 && error.errors.some((item) => item.field === 'ngay')
  );
});