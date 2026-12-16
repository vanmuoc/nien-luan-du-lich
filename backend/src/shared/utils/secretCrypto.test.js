// src/shared/utils/secretCrypto.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  deriveKey,
  encryptSecret,
  decryptSecret,
  generateSecret,
} = require('./secretCrypto');

const SECRET = 'jwt-secret-dung-cho-test-0123456789';

test('mã hoá rồi giải mã trả lại đúng chuỗi gốc', () => {
  const plain = 'sepay_wh_9f3a8c1d2b';
  const encrypted = encryptSecret(plain, SECRET);

  assert.ok(encrypted.startsWith('v1.'));
  assert.notEqual(encrypted, plain);
  assert.equal(decryptSecret(encrypted, SECRET), plain);
});

test('hai lần mã hoá cùng chuỗi cho ra bản mã khác nhau (IV ngẫu nhiên)', () => {
  const a = encryptSecret('abc', SECRET);
  const b = encryptSecret('abc', SECRET);
  assert.notEqual(a, b);
  assert.equal(decryptSecret(a, SECRET), 'abc');
  assert.equal(decryptSecret(b, SECRET), 'abc');
});

test('sai khoá hoặc bản mã bị sửa thì trả null', () => {
  const encrypted = encryptSecret('abc', SECRET);
  assert.equal(decryptSecret(encrypted, 'khoa-khac'), null);

  const parts = encrypted.split('.');
  parts[3] = Buffer.from('bi sua').toString('base64url');
  assert.equal(decryptSecret(parts.join('.'), SECRET), null);
});

test('giá trị không phải định dạng của mình thì trả null', () => {
  assert.equal(decryptSecret(null, SECRET), null);
  assert.equal(decryptSecret('', SECRET), null);
  assert.equal(decryptSecret('plain-text', SECRET), null);
  assert.equal(decryptSecret('v1.abc', SECRET), null);
});

test('deriveKey từ cùng secret cho cùng khoá 32 byte', () => {
  assert.equal(deriveKey(SECRET).length, 32);
  assert.ok(deriveKey(SECRET).equals(deriveKey(SECRET)));
  assert.ok(!deriveKey(SECRET).equals(deriveKey(`${SECRET}x`)));
});

test('generateSecret trả chuỗi 32 ký tự khác nhau mỗi lần', () => {
  const a = generateSecret();
  const b = generateSecret();
  assert.equal(a.length, 32);
  assert.notEqual(a, b);
});
