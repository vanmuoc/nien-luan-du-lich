// src/shared/utils/sepaySignature.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { kyHmac, verifySignature } = require('./sepaySignature');

const SECRET = 'khoa-thu-nghiem-sepay';
const RAW = Buffer.from('{"id":92704,"transferAmount":1428900}', 'utf8');
const NOW = 1766000000;

test('kyHmac: ký trên đúng chuỗi {timestamp}.{raw_body}', () => {
  assert.equal(
    kyHmac(SECRET, NOW, RAW),
    require('node:crypto')
      .createHmac('sha256', SECRET)
      .update(`${NOW}.`)
      .update(RAW)
      .digest('hex')
  );
});

test('verifySignature: chữ ký đúng thì qua', () => {
  const signature = `sha256=${kyHmac(SECRET, NOW, RAW)}`;
  assert.deepEqual(verifySignature({ secret: SECRET, signature, timestamp: NOW, rawBody: RAW, now: NOW }), {
    ok: true,
  });
});

test('verifySignature: chấp nhận chữ ký không có tiền tố sha256=', () => {
  const signature = kyHmac(SECRET, NOW, RAW);
  assert.equal(
    verifySignature({ secret: SECRET, signature, timestamp: NOW, rawBody: RAW, now: NOW }).ok,
    true
  );
});

test('verifySignature: sai secret hoặc body bị sửa thì trượt', () => {
  const signature = `sha256=${kyHmac(SECRET, NOW, RAW)}`;
  assert.equal(
    verifySignature({ secret: 'sai', signature, timestamp: NOW, rawBody: RAW, now: NOW }).reason,
    'SAI_CHU_KY'
  );
  assert.equal(
    verifySignature({
      secret: SECRET,
      signature,
      timestamp: NOW,
      rawBody: Buffer.from('{"id":1}', 'utf8'),
      now: NOW,
    }).reason,
    'SAI_CHU_KY'
  );
});

test('verifySignature: lệch quá 300 giây bị từ chối', () => {
  const signature = `sha256=${kyHmac(SECRET, NOW, RAW)}`;
  assert.deepEqual(
    verifySignature({ secret: SECRET, signature, timestamp: NOW, rawBody: RAW, now: NOW + 301 }),
    { ok: false, reason: 'QUA_HAN' }
  );
  assert.equal(
    verifySignature({ secret: SECRET, signature, timestamp: NOW, rawBody: RAW, now: NOW + 299 }).ok,
    true
  );
});

test('verifySignature: thiếu dữ liệu', () => {
  assert.equal(verifySignature({}).reason, 'THIEU_DU_LIEU');
  assert.equal(
    verifySignature({ secret: SECRET, signature: 'sha256=00', timestamp: 'abc', rawBody: RAW }).reason,
    'SAI_TIMESTAMP'
  );
});
