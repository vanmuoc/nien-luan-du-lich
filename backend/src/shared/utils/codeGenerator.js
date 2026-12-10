// src/shared/utils/codeGenerator.js
const db = require('../../config/db');

const IDENTIFIER = /^[a-z_][a-z0-9_]*$/;
// Prefix rỗng cho phép bảng dùng mã thuần số (tỉnh: "01", xã: "32248")
const PREFIX = /^[A-Za-z0-9_]*$/;

function assertIdentifier(value, label) {
  if (!IDENTIFIER.test(String(value))) {
    throw new Error(`codeGenerator: ${label} không hợp lệ (${value})`);
  }
}

/**
 * Sinh mã kế tiếp dạng <PREFIX><số padStart> (BE-GEN-02).
 * `table`/`column` chỉ nhận hằng số nội bộ, KHÔNG nhận input người dùng.
 *
 * @param {string} prefix ví dụ 'TINH'
 * @param {string} table tên bảng snake_case
 * @param {string} column tên cột mã
 * @param {number} [pad] số chữ số đệm
 * @param {{query:Function}} [client] client của transaction nếu có
 * @returns {Promise<string>}
 */
async function nextCode(prefix, table, column, pad = 2, client = db) {
  assertIdentifier(table, 'table');
  assertIdentifier(column, 'column');
  if (!PREFIX.test(String(prefix))) {
    throw new Error(`codeGenerator: prefix không hợp lệ (${prefix})`);
  }

  const { rows } = await client.query(
    `SELECT COALESCE(MAX(SUBSTRING(${column} FROM '\\d+$')::int), 0) AS max
       FROM ${table}`
  );
  const next = Number(rows[0].max) + 1;
  return `${prefix}${String(next).padStart(pad, '0')}`;
}

/**
 * Như nextCode nhưng khóa advisory trong transaction hiện tại,
 * tránh 2 request sinh cùng một mã (BE-GEN-04).
 * Phải gọi bên trong BEGIN ... COMMIT.
 *
 * @param {{query:Function}} client
 * @param {string} prefix
 * @param {string} table
 * @param {string} column
 * @param {number} [pad]
 */
async function nextCodeWithLock(client, prefix, table, column, pad = 2) {
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`code:${table}`]);
  return nextCode(prefix, table, column, pad, client);
}

module.exports = { nextCode, nextCodeWithLock };
