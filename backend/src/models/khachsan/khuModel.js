// src/models/khachsan/khuModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');

const TABLE = 'khu';
const COLUMNS = 'khu_ma, khu_ten, khu_mota, ks_ma';

/**
 * Khu (khu vực) thuộc một khách sạn. Chỉ SQL + map row (BE-MD-01).
 */
const KhuModel = {
  /** Danh sách khu của khách sạn, kèm số tầng trực thuộc (dropdown, trần 1000). */
  getByKsMa: async (ksMa) => {
    const { rows } = await db.query(
      `SELECT k.*, (SELECT COUNT(*)::int FROM tang t WHERE t.khu_ma = k.khu_ma) AS so_tang
         FROM ${TABLE} k
        WHERE k.ks_ma = $1
        ORDER BY k.khu_ma ASC
        LIMIT 1000`,
      [ksMa]
    );
    return rows;
  },

  /** Danh sách phân trang phía server (PERF-07, FE-PAG-01). */
  getPage: async ({ ksMa, limit, offset, q }) => {
    const keyword = likePattern(q);
    const params = [ksMa];
    if (keyword) params.push(keyword);
    const where = keyword
      ? 'WHERE k.ks_ma = $1 AND (k.khu_ten ILIKE $2 OR k.khu_ma ILIKE $2)'
      : 'WHERE k.ks_ma = $1';

    const [items, count] = await Promise.all([
      db.query(
        `SELECT k.*, (SELECT COUNT(*)::int FROM tang t WHERE t.khu_ma = k.khu_ma) AS so_tang
           FROM ${TABLE} k
           ${where}
          ORDER BY k.khu_ma ASC
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
      db.query(`SELECT COUNT(*)::int AS total FROM ${TABLE} k ${where}`, params),
    ]);

    return { items: items.rows, total: count.rows[0].total };
  },

  getById: async (id) => {
    const { rows } = await db.query(
      `SELECT ${COLUMNS} FROM ${TABLE} WHERE khu_ma = $1`,
      [id]
    );
    return rows[0] || null;
  },

  /** Khu thuộc đúng khách sạn đang đăng nhập (BE-AUTH-10). */
  findOwned: async (id, ksMa) => {
    const { rows } = await db.query(
      `SELECT ${COLUMNS} FROM ${TABLE} WHERE khu_ma = $1 AND ks_ma = $2`,
      [id, ksMa]
    );
    return rows[0] || null;
  },

  /** Lọc trong danh sách mã: chỉ trả về những khu thuộc khách sạn (BE-AUTH-10). */
  findOwnedMany: async (ids, ksMa) => {
    if (!Array.isArray(ids) || ids.length === 0) return [];
    const { rows } = await db.query(
      `SELECT khu_ma FROM ${TABLE} WHERE ks_ma = $1 AND khu_ma = ANY($2::varchar[])`,
      [ksMa, ids]
    );
    return rows.map((row) => row.khu_ma);
  },

  insert: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO ${TABLE} (khu_ma, khu_ten, khu_mota, ks_ma)
       VALUES ($1, $2, $3, $4) RETURNING ${COLUMNS}`,
      [data.khu_ma, data.khu_ten, data.khu_mota ?? null, data.ks_ma]
    );
    return rows[0];
  },

  update: async (id, data) => {
    const { rows } = await db.query(
      `UPDATE ${TABLE} SET khu_ten = $1, khu_mota = $2
        WHERE khu_ma = $3 RETURNING ${COLUMNS}`,
      [data.khu_ten, data.khu_mota ?? null, id]
    );
    return rows[0] || null;
  },

  remove: async (id) => {
    const { rows } = await db.query(
      `DELETE FROM ${TABLE} WHERE khu_ma = $1 RETURNING khu_ma`,
      [id]
    );
    return rows[0] || null;
  },
};

module.exports = KhuModel;
