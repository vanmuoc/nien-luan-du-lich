// src/models/san/khungGioModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');

const TABLE = 'phong_khung_gio';
const COLUMNS = 'kg_ma, kg_ten, kg_checkin, kg_checkout, ks_ma';

/**
 * Khung giờ thuê của khách sạn. Chỉ SQL + map row (BE-MD-01).
 */
const KhungGioModel = {
  getByKs: async (ksMa) => {
    const { rows } = await db.query(
      `SELECT ${COLUMNS} FROM ${TABLE}
        WHERE ks_ma = $1
        ORDER BY kg_checkin ASC, kg_ma ASC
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
      ? 'WHERE ks_ma = $1 AND (kg_ten ILIKE $2 OR kg_ma ILIKE $2)'
      : 'WHERE ks_ma = $1';

    const [items, count] = await Promise.all([
      db.query(
        `SELECT ${COLUMNS} FROM ${TABLE} ${where}
          ORDER BY kg_checkin ASC, kg_ma ASC
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
      db.query(`SELECT COUNT(*)::int AS total FROM ${TABLE} ${where}`, params),
    ]);

    return { items: items.rows, total: count.rows[0].total };
  },

  getById: async (id) => {
    const { rows } = await db.query(`SELECT ${COLUMNS} FROM ${TABLE} WHERE kg_ma = $1`, [id]);
    return rows[0] || null;
  },

  /** Khung giờ thuộc khách sạn đang đăng nhập (BE-AUTH-10). */
  findOwned: async (id, ksMa) => {
    const { rows } = await db.query(
      `SELECT ${COLUMNS} FROM ${TABLE} WHERE kg_ma = $1 AND ks_ma = $2`,
      [id, ksMa]
    );
    return rows[0] || null;
  },

  insert: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO ${TABLE} (kg_ma, kg_ten, kg_checkin, kg_checkout, ks_ma)
       VALUES ($1, $2, $3, $4, $5) RETURNING ${COLUMNS}`,
      [data.kg_ma, data.kg_ten, data.kg_checkin, data.kg_checkout, data.ks_ma]
    );
    return rows[0];
  },

  update: async (id, data) => {
    const { rows } = await db.query(
      `UPDATE ${TABLE} SET kg_ten = $1, kg_checkin = $2, kg_checkout = $3
        WHERE kg_ma = $4 RETURNING ${COLUMNS}`,
      [data.kg_ten, data.kg_checkin, data.kg_checkout, id]
    );
    return rows[0] || null;
  },

  remove: async (id) => {
    const { rows } = await db.query(
      `DELETE FROM ${TABLE} WHERE kg_ma = $1 RETURNING kg_ma`,
      [id]
    );
    return rows[0] || null;
  },
};

module.exports = KhungGioModel;
