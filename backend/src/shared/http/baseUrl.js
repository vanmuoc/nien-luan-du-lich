// src/shared/http/baseUrl.js
/**
 * Địa chỉ công khai của backend để ghép URL webhook cho khách sạn dán vào SePay
 * (UC-KS-TAIKHOAN-02).
 *
 * Khi chạy sau tunnel (`cloudflared`), Express nhận `http` vì TLS kết thúc ở Cloudflare,
 * nên phải đọc `x-forwarded-proto`/`x-forwarded-host` trước. Không tự đoán domain.
 *
 * @param {import('express').Request} req
 * @returns {string} ví dụ `https://abc.trycloudflare.com` hoặc `http://localhost:8080`
 */
function getBaseUrl(req) {
  const proto = String(req.get('x-forwarded-proto') || req.protocol || 'http')
    .split(',')[0]
    .trim();
  const host = String(req.get('x-forwarded-host') || req.get('host') || '').trim();
  return `${proto}://${host}`;
}

module.exports = { getBaseUrl };
