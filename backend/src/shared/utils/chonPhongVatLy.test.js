// src/shared/utils/chonPhongVatLy.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  laPhongVatLy,
  tachSoPhong,
  sapPhongTheoLauChuaDung,
  chonPhongVatLy,
} = require('./chonPhongVatLy');

const phong = (phong_ma, phong_so, tang_stt = 'T1') => ({ phong_ma, phong_so, tang_stt });

test('laPhongVatLy: phòng đại diện không phải phòng vật lý (TON-01)', () => {
  assert.equal(laPhongVatLy({ is_dai_dien: false }), true);
  assert.equal(laPhongVatLy({ is_dai_dien: null }), true);
  assert.equal(laPhongVatLy({}), true);
  assert.equal(laPhongVatLy({ is_dai_dien: true }), false);
});

test('tachSoPhong: tách tiền tố và số cuối', () => {
  assert.deepEqual(tachSoPhong('AA.105'), { tien_to: 'AA.', so: 105 });
  assert.deepEqual(tachSoPhong(' 12 '), { tien_to: '', so: 12 });
  assert.equal(tachSoPhong('AA.'), null);
  assert.equal(tachSoPhong(null), null);
});

test('sapPhongTheoLauChuaDung: chưa dùng lên đầu, hoà thì số phòng nhỏ trước (TON-03)', () => {
  const danhSach = [phong('P3', 'AA.106'), phong('P1', 'AA.104'), phong('P4', 'AA.105')];
  const lichSu = new Map([
    ['P3', '2026-12-10'],
    ['P1', '2026-12-12'],
  ]);

  const daSap = sapPhongTheoLauChuaDung(danhSach, lichSu);
  assert.deepEqual(
    daSap.map((item) => item.phong_ma),
    ['P4', 'P3', 'P1']
  );
  // Không sửa mảng truyền vào.
  assert.equal(danhSach[0].phong_ma, 'P3');
});

test('chonPhongVatLy: hạt nhân lâu nhất rồi mở sang phòng kề', () => {
  const danhSach = [phong('P4', 'AA.104'), phong('P5', 'AA.105'), phong('P6', 'AA.106')];
  const lichSu = new Map([
    ['P4', '2026-12-11'],
    ['P5', '2026-12-01'],
    ['P6', '2026-12-09'],
  ]);

  const chon = chonPhongVatLy({ danhSach, soLuong: 3, lichSu });
  assert.deepEqual(
    chon.map((item) => item.phong_so),
    ['AA.104', 'AA.105', 'AA.106']
  );
});

test('chonPhongVatLy: hạt nhân bị chiếm thì nhảy sang phòng kề còn trống', () => {
  const danhSach = [
    phong('P4', 'AA.104'),
    phong('P5', 'AA.105'),
    phong('P6', 'AA.106'),
    phong('P7', 'AA.107'),
  ];
  const lichSu = new Map([
    ['P4', '2026-12-11'],
    ['P5', '2026-12-01'],
    ['P6', '2026-12-09'],
    ['P7', '2026-12-10'],
  ]);

  const chon = chonPhongVatLy({
    danhSach,
    soLuong: 3,
    lichSu,
    biChiem: (item) => item.phong_ma === 'P4',
  });
  assert.deepEqual(
    chon.map((item) => item.phong_so),
    ['AA.105', 'AA.106', 'AA.107']
  );
});

test('chonPhongVatLy: hết phòng kề mới lấy phòng trống lâu nhất kế tiếp', () => {
  const danhSach = [
    phong('P2', 'AA.102'),
    phong('P3', 'AA.103'),
    phong('P5', 'AA.105'),
    // Khác tầng nên không phải "kề" dù số gần.
    phong('P7', 'AA.107', 'T2'),
  ];
  const lichSu = new Map([
    ['P2', '2026-12-10'],
    ['P3', '2026-12-06'],
    ['P5', '2026-12-01'],
    ['P7', '2026-12-08'],
  ]);

  const chon = chonPhongVatLy({ danhSach, soLuong: 3, lichSu });
  assert.deepEqual(
    chon.map((item) => item.phong_so),
    ['AA.102', 'AA.103', 'AA.105']
  );
});

test('chonPhongVatLy: cùng tầng thì phòng cách 2 số vẫn gần hơn phòng tầng khác', () => {
  const danhSach = [
    phong('P2', 'AA.102'),
    phong('P3', 'AA.103'),
    phong('P5', 'AA.105'),
    phong('P7', 'AA.107'),
  ];
  const lichSu = new Map([
    ['P2', '2026-12-02'],
    ['P3', '2026-12-06'],
    ['P5', '2026-12-01'],
    ['P7', '2026-12-08'],
  ]);

  const chon = chonPhongVatLy({ danhSach, soLuong: 3, lichSu });
  assert.deepEqual(
    chon.map((item) => item.phong_so),
    ['AA.103', 'AA.105', 'AA.107']
  );
});

test('chonPhongVatLy: không đủ phòng thì trả null để service 409 (TON-04)', () => {
  const danhSach = [phong('P1', 'AA.101'), phong('P2', 'AA.102')];
  assert.equal(chonPhongVatLy({ danhSach, soLuong: 3 }), null);
  assert.deepEqual(chonPhongVatLy({ danhSach: [], soLuong: 0 }), []);
});
