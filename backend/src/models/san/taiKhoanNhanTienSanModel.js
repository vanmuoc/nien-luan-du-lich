// src/models/san/taiKhoanNhanTienSanModel.js
const db = require('../../config/db');

/**
 * Tài khoản ngân hàng nhận **phí sàn** của từng sàn thương mại điện tử
 * (`thongtinnhantien_stmdtdl`, UC-ADM-PHISAN-01). Chỉ SQL + map row (BE-MD-01).
 *
 * Bảng này vốn chỉ có `(stmdtl_ma, nhg_ma, sotaikhoan)`; migration `017` thêm chủ tài
 * khoản, cờ mặc định và webhook secret để dùng được đúng luồng QR + webhook như bên
 * khách sạn (`thongtinnhantien_khachsan`).
 *
 * `ttnt_stmdtl_webhook_secret` lưu **bản đã mã hoá** — model không tự giải mã (SEC-04).
 */

const COT = `
  t.stmdtl_ma, t.nhg_ma, t.ttnt_stmdtl_sotaikhoan, t.ttnt_stmdtl_chutaikhoan,
  t.ttnt_stmdtl_macdinh, t.ttnt_stmdtl_webhook_secret, t.ttnt_stmdtl_webhook_secret_saved_at,
  n.nhg_ten, n.nhg_bin, n.nhg_logo`;

const TaiKhoanNhanTienSanModel = {
  /** Tài khoản mặc định trước, còn lại theo mã ngân hàng (phân trang phía server). */
  listBySan: async (stmdtlMa, { limit, offset }, client = db) => {
    const { rows } = await client.query(
      `SELECT ${COT}
         FROM thongtinnhantien_stmdtdl t
         JOIN nganhang n ON n.nhg_ma = t.nhg_ma
        WHERE t.stmdtl_ma = $1
        ORDER BY t.ttnt_stmdtl_macdinh DESC, t.nhg_ma ASC
        LIMIT $2 OFFSET $3`,
      [stmdtlMa, limit, offset]
    );
    return rows;
  },

  getOne: async (stmdtlMa, nhgMa, client = db) => {
    const { rows } = await client.query(
      `SELECT ${COT}
         FROM thongtinnhantien_stmdtdl t
         JOIN nganhang n ON n.nhg_ma = t.nhg_ma
        WHERE t.stmdtl_ma = $1 AND t.nhg_ma = $2`,
      [stmdtlMa, nhgMa]
    );
    return rows[0] || null;
  },

  /** Tài khoản đang nhận phí của sàn; chưa đặt mặc định ⇒ `null`. */
  getMacDinh: async (stmdtlMa, client = db) => {
    const { rows } = await client.query(
      `SELECT ${COT}
         FROM thongtinnhantien_stmdtdl t
         JOIN nganhang n ON n.nhg_ma = t.nhg_ma
        WHERE t.stmdtl_ma = $1 AND t.ttnt_stmdtl_macdinh
        LIMIT 1`,
      [stmdtlMa]
    );
    return rows[0] || null;
  },

  /** Secret đã mã hoá của đúng cặp (sàn, ngân hàng) — dùng cho webhook. */
  getSecret: async (stmdtlMa, nhgMa, client = db) => {
    const { rows } = await client.query(
      `SELECT ttnt_stmdtl_webhook_secret
         FROM thongtinnhantien_stmdtdl
        WHERE stmdtl_ma = $1 AND nhg_ma = $2`,
      [stmdtlMa, nhgMa]
    );
    return rows[0] ? rows[0].ttnt_stmdtl_webhook_secret : null;
  },

  countBySan: async (stmdtlMa, client = db) => {
    const { rows } = await client.query(
      `SELECT COUNT(*)::int AS total FROM thongtinnhantien_stmdtdl WHERE stmdtl_ma = $1`,
      [stmdtlMa]
    );
    return rows[0].total;
  },

  /** Chỉ một tài khoản mặc định / sàn (index `uq_ttnt_stmdtl_macdinh`). */
  clearMacDinh: async (stmdtlMa, client = db) => {
    await client.query(
      `UPDATE thongtinnhantien_stmdtdl
          SET ttnt_stmdtl_macdinh = FALSE
        WHERE stmdtl_ma = $1 AND ttnt_stmdtl_macdinh`,
      [stmdtlMa]
    );
  },

  setMacDinh: async (stmdtlMa, nhgMa, client = db) => {
    await TaiKhoanNhanTienSanModel.clearMacDinh(stmdtlMa, client);
    const { rows } = await client.query(
      `UPDATE thongtinnhantien_stmdtdl
          SET ttnt_stmdtl_macdinh = TRUE
        WHERE stmdtl_ma = $1 AND nhg_ma = $2
        RETURNING stmdtl_ma, nhg_ma`,
      [stmdtlMa, nhgMa]
    );
    return rows[0] || null;
  },

  insert: async (client, data) => {
    const secret = data.ttnt_stmdtl_webhook_secret ?? null;
    await client.query(
      `INSERT INTO thongtinnhantien_stmdtdl
         (stmdtl_ma, nhg_ma, ttnt_stmdtl_sotaikhoan, ttnt_stmdtl_chutaikhoan,
          ttnt_stmdtl_macdinh, ttnt_stmdtl_webhook_secret, ttnt_stmdtl_webhook_secret_saved_at)
       VALUES ($1, $2, $3, $4, $5, $6::text,
               CASE WHEN $6::text IS NULL THEN NULL ELSE now() END)`,
      [
        data.stmdtl_ma,
        data.nhg_ma,
        data.ttnt_stmdtl_sotaikhoan,
        data.ttnt_stmdtl_chutaikhoan,
        data.ttnt_stmdtl_macdinh,
        secret,
      ]
    );
  },

  update: async (client, data) => {
    const { rows } = await client.query(
      `UPDATE thongtinnhantien_stmdtdl
          SET ttnt_stmdtl_sotaikhoan = $3,
              ttnt_stmdtl_chutaikhoan = $4
        WHERE stmdtl_ma = $1 AND nhg_ma = $2
        RETURNING stmdtl_ma`,
      [data.stmdtl_ma, data.nhg_ma, data.ttnt_stmdtl_sotaikhoan, data.ttnt_stmdtl_chutaikhoan]
    );
    return rows[0] || null;
  },

  saveSecret: async (client, { stmdtlMa, nhgMa, secret }) => {
    await client.query(
      `UPDATE thongtinnhantien_stmdtdl
          SET ttnt_stmdtl_webhook_secret = $3,
              ttnt_stmdtl_webhook_secret_saved_at = now()
        WHERE stmdtl_ma = $1 AND nhg_ma = $2`,
      [stmdtlMa, nhgMa, secret]
    );
  },

  /** Không cho xoá tài khoản đã dùng cho phiếu thu (FK `thanhtoan_phisan.ttps_nhg_ma`). */
  remove: async (stmdtlMa, nhgMa, client = db) => {
    const { rows } = await client.query(
      `DELETE FROM thongtinnhantien_stmdtdl
        WHERE stmdtl_ma = $1 AND nhg_ma = $2
        RETURNING stmdtl_ma, nhg_ma`,
      [stmdtlMa, nhgMa]
    );
    return rows[0] || null;
  },
};

module.exports = TaiKhoanNhanTienSanModel;
