// src/shared/utils/phongCongKhai.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  TTDP_DA_DUYET,
  WHERE_PHONG_DAI_DIEN_HOAC_DOC_LAP,
  WHERE_PHONG_CONG_KHAI,
} = require('./phongCongKhai');

/** Bỏ xuống dòng/thụt lề để so khớp mệnh đề SQL. */
const flat = (sql) => sql.replace(/\s+/g, ' ').trim();

test('mã trạng thái đã duyệt là TTDP03', () => {
  assert.equal(TTDP_DA_DUYET, 'TTDP03');
});

test('điều kiện chung nhận cả phòng đại diện và phòng độc lập', () => {
  const sql = flat(WHERE_PHONG_DAI_DIEN_HOAC_DOC_LAP);
  assert.match(sql, /p\.is_dai_dien = TRUE/);
  assert.match(sql, /p\.nhom_phong_ma IS NULL/);
});

test('phòng vật lý bị loại khi nhóm còn phòng đại diện', () => {
  const sql = flat(WHERE_PHONG_DAI_DIEN_HOAC_DOC_LAP);
  assert.match(
    sql,
    /NOT EXISTS \( SELECT 1 FROM phong dai WHERE dai\.nhom_phong_ma = p\.nhom_phong_ma AND dai\.is_dai_dien = TRUE \)/
  );
});

test('công khai = điều kiện chung + trạng thái mới nhất của chính phòng là TTDP03', () => {
  const sql = flat(WHERE_PHONG_CONG_KHAI);
  assert.ok(sql.startsWith(flat(WHERE_PHONG_DAI_DIEN_HOAC_DOC_LAP)));
  assert.match(sql, /c\.phong_ma = p\.phong_ma/);
  assert.match(sql, /ORDER BY c\.thoigian DESC, c\.id DESC LIMIT 1\) = 'TTDP03'/);
  assert.ok(
    !/dai\.phong_ma/.test(sql),
    'trạng thái duyệt phải lấy của chính phòng, không lấy của phòng đại diện'
  );
});
