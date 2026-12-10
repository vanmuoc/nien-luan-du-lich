// src/config/db.js
const { Pool } = require('pg');
const { env } = require('./env');

const pool = new Pool({
  host: env.db.host,
  port: env.db.port,
  database: env.db.database,
  user: env.db.user,
  password: env.db.password,
});

let connected = false;

pool.on('connect', () => {
  // Chỉ báo trạng thái một lần, KHÔNG log tên user/mật khẩu (P0-#2, CFG-06)
  if (connected) return;
  connected = true;
  console.log('PostgreSQL: kết nối thành công');
});

pool.on('error', (error) => {
  console.error('PostgreSQL: lỗi kết nối:', error.message);
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  connect: () => pool.connect(),
  pool,
};
