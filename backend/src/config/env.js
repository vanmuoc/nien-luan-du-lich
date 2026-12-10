// src/config/env.js
const path = require('path');

require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const REQUIRED_KEYS = [
  'DB_HOST',
  'DB_PORT',
  'DB_NAME',
  'DB_USER',
  'DB_PASS',
  'JWT_SECRET',
];

/**
 * Đọc và kiểm tra biến môi trường khi khởi động (CFG-01, CFG-05).
 * Không log giá trị secret (CFG-06).
 */
function loadEnv() {
  const missing = REQUIRED_KEYS.filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(`Thiếu biến môi trường bắt buộc: ${missing.join(', ')}`);
  }

  if (String(process.env.JWT_SECRET).length < 32) {
    console.warn('[CẢNH BÁO] JWT_SECRET ngắn hơn 32 ký tự (BE-AUTH-04)');
  }

  const corsOrigins = String(process.env.CORS_ORIGIN || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: Number(process.env.PORT) || 3000,
    jwtSecret: process.env.JWT_SECRET,
    corsOrigins,
    db: {
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT) || 5432,
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASS,
    },
  };
}

const env = loadEnv();

module.exports = { env, loadEnv };
