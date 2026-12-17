// src/models/khachsan/hinhAnhKhachSanModel.js
const db = require('../../config/db');

const TABLE = 'hinhanhkhachsan';

/**
 * Ảnh giới thiệu của khách sạn (bảng `hinhanhkhachsan`). Chỉ SQL + map row (BE-MD-01).
 * Các hàm nhận `client` để service chạy trong transaction (BE-TX-03).
 */
const HinhAnhKhachSanModel = {
  /** Toàn bộ ảnh của khách sạn theo thứ tự khách sạn đặt. */
  listByHotel: async (ksMa, client = db) => {
    const { rows } = await client.query(
      `SELECT haks_ma, haks_link, haks_anhchinh, haks_mota, haks_sothutu, ks_ma
         FROM ${TABLE}
        WHERE ks_ma = $1
        ORDER BY haks_sothutu ASC NULLS LAST, haks_ma ASC
        LIMIT 200`,
      [ksMa]
    );
    return rows;
  },

  /** Một ảnh, chỉ trả khi ảnh thuộc khách sạn đang đăng nhập (BE-AUTH-10). */
  findOwnedImage: async (haksMa, ksMa, client = db) => {
    const { rows } = await client.query(
      `SELECT haks_ma, haks_link, haks_anhchinh, haks_mota, haks_sothutu, ks_ma
         FROM ${TABLE}
        WHERE haks_ma = $1 AND ks_ma = $2`,
      [haksMa, ksMa]
    );
    return rows[0] || null;
  },

  /** Khoá advisory theo khách sạn: tuần tự hoá thao tác ảnh (một ảnh chính tại một thời điểm). */
  lockHotel: async (ksMa, client = db) => {
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
      `hinh-anh-khach-san:${ksMa}`,
    ]);
  },

  insert: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO ${TABLE}
         (haks_ma, haks_link, haks_anhchinh, haks_mota, haks_sothutu, ks_ma)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        data.haks_ma,
        data.haks_link ?? null,
        data.haks_anhchinh ?? false,
        data.haks_mota ?? null,
        data.haks_sothutu ?? 0,
        data.ks_ma,
      ]
    );
    return rows[0];
  },

  /** Bỏ cờ ảnh chính của khách sạn, trừ ảnh `exceptId` nếu có. */
  clearMain: async (ksMa, client = db, exceptId = null) => {
    await client.query(
      `UPDATE ${TABLE}
          SET haks_anhchinh = FALSE
        WHERE ks_ma = $1
          AND haks_anhchinh IS TRUE
          AND ($2::varchar IS NULL OR haks_ma <> $2)`,
      [ksMa, exceptId]
    );
  },

  /** Cập nhật mô tả/ảnh chính; chỉ ghi trường có trong `payload`. */
  update: async (client, haksMa, payload = {}) => {
    const sets = [];
    const params = [];

    if (payload.haks_mota !== undefined) {
      params.push(payload.haks_mota);
      sets.push(`haks_mota = $${params.length}`);
    }
    if (payload.haks_anhchinh !== undefined) {
      params.push(payload.haks_anhchinh);
      sets.push(`haks_anhchinh = $${params.length}`);
    }
    if (!sets.length) return null;

    params.push(haksMa);
    const { rows } = await client.query(
      `UPDATE ${TABLE}
          SET ${sets.join(', ')}
        WHERE haks_ma = $${params.length}
        RETURNING *`,
      params
    );
    return rows[0] || null;
  },

  updateOrder: async (client, ksMa, haksMa, soThuTu) => {
    await client.query(
      `UPDATE ${TABLE}
          SET haks_sothutu = $1
        WHERE ks_ma = $2 AND haks_ma = $3`,
      [soThuTu, ksMa, haksMa]
    );
  },

  remove: async (client, haksMa) => {
    const { rows } = await client.query(
      `DELETE FROM ${TABLE}
        WHERE haks_ma = $1
        RETURNING haks_ma, haks_link, haks_anhchinh, ks_ma`,
      [haksMa]
    );
    return rows[0] || null;
  },

  /** Đưa ảnh đầu tiên còn lại (theo thứ tự) thành ảnh chính. */
  setFirstAsMain: async (client, ksMa) => {
    await client.query(
      `UPDATE ${TABLE}
          SET haks_anhchinh = TRUE
        WHERE haks_ma = (
                SELECT haks_ma
                  FROM ${TABLE}
                 WHERE ks_ma = $1
                 ORDER BY haks_sothutu ASC NULLS LAST, haks_ma ASC
                 LIMIT 1
              )`,
      [ksMa]
    );
  },

  /** Số dòng còn trỏ tới cùng một URL (dùng trước khi xoá file vật lý). */
  countLinkReferences: async (link) => {
    const { rows } = await db.query(
      `SELECT COUNT(*)::int AS total FROM ${TABLE} WHERE haks_link = $1`,
      [link]
    );
    return rows[0]?.total || 0;
  },
};

module.exports = HinhAnhKhachSanModel;
