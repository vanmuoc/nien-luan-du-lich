// src/shared/utils/sepaySignature.js
/**
 * Xác thực chữ ký webhook SePay (UC-KH-THANHTOAN-01 §4).
 *
 * SePay gửi `X-SePay-Signature: sha256={hex}` và `X-SePay-Timestamp` (giây).
 * Chuỗi được ký là `{timestamp}.{raw_body}` — phải dùng **body thô** đúng từng byte,
 * không dùng object đã parse lại.
 *
 * Tham chiếu: tài liệu SePay "Xác thực webhook" (HMAC-SHA256).
 * Hàm thuần, chỉ dùng `crypto` có sẵn trong Node (không thêm thư viện).
 */

const crypto = require('crypto');

/** Lệch thời gian tối đa giữa hai bên (giây) — chống gửi lại request cũ. */
const LE_LECH_TOI_DA_GIAY = 300;

/**
 * @param {string} secret
 * @param {string|number} timestamp
 * @param {Buffer|string} rawBody
 * @returns {string} hex (64 ký tự)
 */
function kyHmac(secret, timestamp, rawBody) {
  return crypto
    .createHmac('sha256', String(secret))
    .update(`${timestamp}.`)
    .update(Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody ?? ''), 'utf8'))
    .digest('hex');
}

/**
 * So sánh chữ ký theo thời gian hằng số.
 *
 * @param {{secret?: string, signature?: string, timestamp?: string|number,
 *          rawBody?: Buffer|string, now?: number, maxSkew?: number}} input
 * @returns {{ok: boolean, reason?: 'THIEU_DU_LIEU'|'SAI_TIMESTAMP'|'QUA_HAN'|'SAI_CHU_KY'}}
 */
function verifySignature({
  secret,
  signature,
  timestamp,
  rawBody,
  now = Math.floor(Date.now() / 1000),
  maxSkew = LE_LECH_TOI_DA_GIAY,
} = {}) {
  if (!secret || !signature || timestamp === undefined || timestamp === null || timestamp === '') {
    return { ok: false, reason: 'THIEU_DU_LIEU' };
  }

  const giay = Number(timestamp);
  if (!Number.isFinite(giay)) return { ok: false, reason: 'SAI_TIMESTAMP' };
  if (Math.abs(now - giay) > maxSkew) return { ok: false, reason: 'QUA_HAN' };

  const nhan = String(signature)
    .trim()
    .replace(/^sha256=/i, '')
    .toLowerCase();
  const dung = kyHmac(secret, timestamp, rawBody);

  const a = Buffer.from(nhan, 'utf8');
  const b = Buffer.from(dung, 'utf8');
  if (a.length !== b.length) return { ok: false, reason: 'SAI_CHU_KY' };

  return crypto.timingSafeEqual(a, b) ? { ok: true } : { ok: false, reason: 'SAI_CHU_KY' };
}

module.exports = { LE_LECH_TOI_DA_GIAY, kyHmac, verifySignature };
