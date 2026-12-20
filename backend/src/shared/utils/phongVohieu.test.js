// src/shared/utils/phongVohieu.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  TTP_VO_HIEU,
  NGAY_VO_HIEU_KET_THUC,
  dangVoHieu,
  voHieuCaPhong,
  khongVoHieu,
  tuVoHieu,
  moTaDonChan,
} = require('./phongVohieu');

/** Bỏ xuống dòng/thụt lề để so khớp mệnh đề SQL. */
const flat = (sql) => sql.replace(/\s+/g, ' ').trim();

test('mã trạng thái vô hiệu là TTP04, hiệu lực mở tới 9999-12-31', () => {
  assert.equal(TTP_VO_HIEU, 'TTP04');
  assert.equal(NGAY_VO_HIEU_KET_THUC, '9999-12-31');
});

test('dangVoHieu: đọc đúng bảng chi tiết trạng thái và khoảng ngày', () => {
  const sql = flat(dangVoHieu('p', '$2::date'));
  assert.match(sql, /FROM chi_tiet_tt_phong c/);
  assert.match(sql, /c\.ttp_ma = 'TTP04'/);
  assert.match(sql, /\$2::date BETWEEN c\.ttp_thoidiembd AND c\.ttp_thoidiemkt/);
  // Không truyền khung giờ ⇒ xét mọi khung giờ (tương thích hành vi cũ).
  assert.ok(!/c\.kg_ma =/.test(sql));
});

test('dangVoHieu: có nhánh kế thừa từ phòng đại diện cùng nhóm', () => {
  const sql = flat(dangVoHieu('v'));
  assert.match(sql, /pv\.phong_ma = v\.phong_ma/);
  assert.match(
    sql,
    /pv\.nhom_phong_ma = v\.nhom_phong_ma AND pv\.is_dai_dien IS TRUE/
  );
  // Ngày mặc định là CURRENT_DATE (phòng đang vô hiệu "bây giờ").
  assert.match(sql, /CURRENT_DATE BETWEEN/);
});

test('dangVoHieu: truyền khung giờ ⇒ lọc đúng khung giờ đó (VH-09)', () => {
  const sql = flat(dangVoHieu('v', 'd.ngay', 'kg.kg_ma'));
  assert.match(sql, /c\.kg_ma = kg\.kg_ma/);
  assert.match(sql, /d\.ngay BETWEEN c\.ttp_thoidiembd AND c\.ttp_thoidiemkt/);
});

test('voHieuCaPhong: đếm đủ khung giờ của khách sạn, không thêm mã trạng thái', () => {
  const sql = flat(voHieuCaPhong('ban', '$2::date'));
  assert.match(sql, /FROM phong_khung_gio kg/);
  assert.match(sql, /JOIN phong pk ON pk\.phong_ma = ban\.phong_ma/);
  assert.match(sql, /WHERE kg\.ks_ma = k\.ks_ma/);
  assert.match(sql, /COUNT\(\*\) > 0/);
  assert.match(sql, /COUNT\(\*\) FILTER \( WHERE NOT .*c\.kg_ma = kg\.kg_ma/);
});

test('khongVoHieu: phủ định của voHieuCaPhong (chỉ ẩn khi mọi khung giờ vô hiệu)', () => {
  assert.equal(
    flat(khongVoHieu('p', 'd.ngay')),
    `NOT ${flat(voHieuCaPhong('p', 'd.ngay'))}`
  );
});

test('tuVoHieu: chỉ xét chính phòng, không có nhánh nhóm', () => {
  const sql = flat(tuVoHieu('p'));
  assert.match(sql, /c\.phong_ma = p\.phong_ma/);
  assert.ok(!/nhom_phong_ma/.test(sql));
});

test('tuVoHieu: truyền khung giờ ⇒ đúng dòng của khung giờ đó', () => {
  const sql = flat(tuVoHieu('p', 'CURRENT_DATE', 'kg.kg_ma'));
  assert.match(sql, /c\.phong_ma = p\.phong_ma/);
  assert.match(sql, /c\.kg_ma = kg\.kg_ma/);
});

test('moTaDonChan: không có đơn ⇒ chuỗi rỗng', () => {
  assert.equal(moTaDonChan([]), '');
});

test('moTaDonChan: liệt kê ngày, khung giờ, mã đơn và phần còn lại', () => {
  const rows = [
    { ngay: '2026-12-20', kg_ten: 'Buổi sáng', hdks_ma: 'HDKS00000001' },
    { ngay: '2026-12-21', kg_ten: 'Qua đêm', hdks_ma: 'HDKS00000002' },
    { ngay: '2026-12-22', kg_ten: 'Buổi chiều', hdks_ma: 'HDKS00000003' },
    { ngay: '2026-12-23', kg_ten: 'Buổi sáng', hdks_ma: 'HDKS00000004' },
  ];

  const loi = moTaDonChan(rows, 2);
  assert.match(loi, /^Chưa vô hiệu được vì còn đơn từ hôm nay: /);
  assert.match(loi, /20\/12\/2026 · Buổi sáng · HDKS00000001/);
  assert.match(loi, /21\/12\/2026 · Qua đêm · HDKS00000002/);
  assert.match(loi, /và 2 suất khác/);
  assert.ok(!loi.includes('HDKS00000003'));
  assert.match(loi, /Huỷ hoặc trả các đơn này trước\.$/);
});
