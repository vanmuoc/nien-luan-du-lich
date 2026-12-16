// src/models/khachsan/taiKhoanNhanTienModel.js
const db = require('../../config/db');

/**
 * Tài khoản ngân hàng nhận tiền của từng khách sạn
 * (`thongtinnhantien_khachsan`, UC-KS-TAIKHOAN-02). Chỉ SQL + map row (BE-MD-01).
 *
 * `ttnt_ks_webhook_secret` lưu **bản đã mã hoá** — model không tự giải mã,
 * việc đó thuộc service (SEC-04).
 */

const COT = `
  t.ks_ma, t.nhg_ma, t.ttnt_ks_sotaikhoan, t.ttnt_ks_chutaikhoan,
  t.ttnt_ks_macdinh, t.ttnt_ks_webhook_secret, t.ttnt_ks_webhook_secret_saved_at,
  n.nhg_ten, n.nhg_bin, n.nhg_logo`;

const TaiKhoanNhanTienModel = {
  /** Tài khoản mặc định trước, còn lại theo mã ngân hàng (phân trang phía server). */
  listByKs: async (ksMa, { limit, offset }, client = db) => {
    const { rows } = await client.query(
      `SELECT ${COT}
         FROM thongtinnhantien_khachsan t
         JOIN nganhang n ON n.nhg_ma = t.nhg_ma
        WHERE t.ks_ma = $1
        ORDER BY t.ttnt_ks_macdinh DESC, t.nhg_ma ASC
        LIMIT $2 OFFSET $3`,
      [ksMa, limit, offset]
    );
    return rows;
  },

  getOne: async (ksMa, nhgMa, client = db) => {
    const { rows } = await client.query(
      `SELECT ${COT}
         FROM thongtinnhantien_khachsan t
         JOIN nganhang n ON n.nhg_ma = t.nhg_ma
        WHERE t.ks_ma = $1 AND t.nhg_ma = $2`,
      [ksMa, nhgMa]
    );
    return rows[0] || null;
  },

  /** Tài khoản đang nhận tiền của khách sạn; chưa đặt mặc định ⇒ `null`. */
  getMacDinh: async (ksMa, client = db) => {
    const { rows } = await client.query(
      `SELECT ${COT}
         FROM thongtinnhantien_khachsan t
         JOIN nganhang n ON n.nhg_ma = t.nhg_ma
        WHERE t.ks_ma = $1 AND t.ttnt_ks_macdinh
        LIMIT 1`,
      [ksMa]
    );
    return rows[0] || null;
  },

  /** Secret đã mã hoá của đúng cặp (khách sạn, ngân hàng) — dùng cho webhook. */
  getSecret: async (ksMa, nhgMa, client = db) => {
    const { rows } = await client.query(
      `SELECT ttnt_ks_webhook_secret
         FROM thongtinnhantien_khachsan
        WHERE ks_ma = $1 AND nhg_ma = $2`,
      [ksMa, nhgMa]
    );
    return rows[0] ? rows[0].ttnt_ks_webhook_secret : null;
  },

  countByKs: async (ksMa, client = db) => {
    const { rows } = await client.query(
      `SELECT COUNT(*)::int AS total FROM thongtinnhantien_khachsan WHERE ks_ma = $1`,
      [ksMa]
    );
    return rows[0].total;
  },

  /** Chỉ một tài khoản mặc định / khách sạn (index `uq_ttnt_ks_macdinh`). */
  clearMacDinh: async (ksMa, client = db) => {
    await client.query(
      `UPDATE thongtinnhantien_khachsan
          SET ttnt_ks_macdinh = FALSE
        WHERE ks_ma = $1 AND ttnt_ks_macdinh`,
      [ksMa]
    );
  },

  setMacDinh: async (ksMa, nhgMa, client = db) => {
    await TaiKhoanNhanTienModel.clearMacDinh(ksMa, client);
    const { rows } = await client.query(
      `UPDATE thongtinnhantien_khachsan
          SET ttnt_ks_macdinh = TRUE
        WHERE ks_ma = $1 AND nhg_ma = $2
        RETURNING ks_ma, nhg_ma`,
      [ksMa, nhgMa]
    );
    return rows[0] || null;
  },

  insert: async (client, data) => {
    const secret = data.ttnt_ks_webhook_secret ?? null;
    await client.query(
      `INSERT INTO thongtinnhantien_khachsan
         (ks_ma, nhg_ma, ttnt_ks_sotaikhoan, ttnt_ks_chutaikhoan,
          ttnt_ks_macdinh, ttnt_ks_webhook_secret, ttnt_ks_webhook_secret_saved_at)
       VALUES ($1, $2, $3, $4, $5, $6::text,
               CASE WHEN $6::text IS NULL THEN NULL ELSE now() END)`,
      [
        data.ks_ma,
        data.nhg_ma,
        data.ttnt_ks_sotaikhoan,
        data.ttnt_ks_chutaikhoan,
        data.ttnt_ks_macdinh,
        secret,
      ]
    );
  },

  update: async (client, data) => {
    const { rows } = await client.query(
      `UPDATE thongtinnhantien_khachsan
          SET ttnt_ks_sotaikhoan = $3,
              ttnt_ks_chutaikhoan = $4
        WHERE ks_ma = $1 AND nhg_ma = $2
        RETURNING ks_ma`,
      [data.ks_ma, data.nhg_ma, data.ttnt_ks_sotaikhoan, data.ttnt_ks_chutaikhoan]
    );
    return rows[0] || null;
  },

  saveSecret: async (client, { ksMa, nhgMa, secret }) => {
    await client.query(
      `UPDATE thongtinnhantien_khachsan
          SET ttnt_ks_webhook_secret = $3,
              ttnt_ks_webhook_secret_saved_at = now()
        WHERE ks_ma = $1 AND nhg_ma = $2`,
      [ksMa, nhgMa, secret]
    );
  },

  remove: async (ksMa, nhgMa, client = db) => {
    const { rows } = await client.query(
      `DELETE FROM thongtinnhantien_khachsan
        WHERE ks_ma = $1 AND nhg_ma = $2
        RETURNING ks_ma, nhg_ma`,
      [ksMa, nhgMa]
    );
    return rows[0] || null;
  },
};

module.exports = TaiKhoanNhanTienModel;
