// src/shared/utils/search.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { likePattern } = require('./search');

test('likePattern: rỗng ⇒ null', () => {
  assert.equal(likePattern(''), null);
  assert.equal(likePattern('   '), null);
  assert.equal(likePattern(undefined), null);
});

test('likePattern: bọc % hai đầu', () => {
  assert.equal(likePattern(' phong '), '%phong%');
});

test('likePattern: thoát wildcard của người dùng (API-09)', () => {
  assert.equal(likePattern('50%_a'), '%50\\%\\_a%');
});

test('likePattern: thoát dấu gạch chéo ngược', () => {
  assert.equal(likePattern('a\\b'), '%a\\\\b%');
});
