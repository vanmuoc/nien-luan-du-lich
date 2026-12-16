// src/shared/utils/secretCrypto.js
/**
 * Mã hoá webhook secret của từng tài khoản nhận tiền trước khi lưu DB
 * (UC-KS-TAIKHOAN-02, SEC-04).
 *
 * - AES-256-GCM (có kiểm tra toàn vẹn), chỉ dùng `crypto` có sẵn của Node (§12.8).
 * - Khoá **suy ra** từ `JWT_SECRET` qua HKDF-SHA256, KHÔNG thêm biến môi trường mới
 *   (`DB-RO-*`: không sửa `.env` của người dùng).
 * - Định dạng lưu: `v1.<iv>.<tag>.<cipher>` (base64url) — có tiền tố phiên bản để
 *   đổi thuật toán sau này mà vẫn đọc được dữ liệu cũ.
 *
 * ⚠️ Đổi `JWT_SECRET` ⇒ không giải mã được secret cũ; khi đó khách sạn phải bấm
 * "Tạo lại secret" và cập nhật lại trên my.sepay.vn.
 */

const crypto = require('crypto');

const ALGO = 'aes-256-gcm';
const VERSION = 'v1';
const SALT = 'nienluan-sepay-webhook-secret-v1';
const INFO = 'sepay-webhook-secret';

/**
 * Khoá 32 byte suy ra từ một chuỗi bí mật (mặc định `JWT_SECRET`).
 *
 * @param {string} [secret]
 * @returns {Buffer}
 */
function deriveKey(secret = process.env.JWT_SECRET) {
  if (!secret) throw new Error('secretCrypto: thiếu JWT_SECRET để suy ra khoá mã hoá');
  const key = crypto.hkdfSync(
    'sha256',
    Buffer.from(String(secret), 'utf8'),
    Buffer.from(SALT, 'utf8'),
    Buffer.from(INFO, 'utf8'),
    32
  );
  return Buffer.from(key);
}

/**
 * @param {string} plain
 * @param {string|Buffer} [secretOrKey] chuỗi bí mật hoặc khoá 32 byte
 * @returns {string}
 */
function encryptSecret(plain, secretOrKey) {
  const key = Buffer.isBuffer(secretOrKey) ? secretOrKey : deriveKey(secretOrKey);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  const encrypted = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return [
    VERSION,
    iv.toString('base64url'),
    tag.toString('base64url'),
    encrypted.toString('base64url'),
  ].join('.');
}

/**
 * Giải mã; dữ liệu hỏng/sai khoá ⇒ `null` (nơi gọi coi như chưa cấu hình).
 *
 * @param {string|null|undefined} value
 * @param {string|Buffer} [secretOrKey]
 * @returns {string|null}
 */
function decryptSecret(value, secretOrKey) {
  if (typeof value !== 'string' || !value.startsWith(`${VERSION}.`)) return null;

  const parts = value.split('.');
  if (parts.length !== 4) return null;

  try {
    const key = Buffer.isBuffer(secretOrKey) ? secretOrKey : deriveKey(secretOrKey);
    const iv = Buffer.from(parts[1], 'base64url');
    const tag = Buffer.from(parts[2], 'base64url');
    const data = Buffer.from(parts[3], 'base64url');

    const decipher = crypto.createDecipheriv(ALGO, key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
}

/**
 * Sinh secret ngẫu nhiên mới (32 ký tự base64url) để khách sạn dán vào SePay.
 *
 * @param {number} [bytes]
 * @returns {string}
 */
function generateSecret(bytes = 24) {
  return crypto.randomBytes(bytes).toString('base64url');
}

module.exports = { deriveKey, encryptSecret, decryptSecret, generateSecret };
