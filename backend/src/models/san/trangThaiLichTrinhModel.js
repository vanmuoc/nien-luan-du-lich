// src/models/san/trangThaiLichTrinhModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');

const TABLE = 'trangthailichtrinh';
const COLUMNS = 'ttlt_ma, ttlt_ten, ttlt_mota, ttlt_icon';

const buildWhere = (keyword) =>
  keyword ? ' WHERE (ttlt_ten ILIKE $1 OR ttlt_ma ILIKE $1)' : '';

const TrangThaiLichTrinhModel = {
  /** Danh sách phân trang phía server (PERF-07). */
  getPage: async ({ limit, offset, q }) => {
    const keyword = likePattern(q);
    const params = keyword ? [keyword] : [];
    const where = buildWhere(keyword);

    const [items, count] = await Promise.all([
      db.query(
        `SELECT ${COLUMNS} FROM ${TABLE}${where}
          ORDER BY ttlt_ma ASC
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
      db.query(`SELECT COUNT(*)::int AS total FROM ${TABLE}${where}`, params),
    ]);

    return { items: items.rows, total: count.rows[0].total };
  },

  /** Bảng tra cứu cho dropdown — không phân trang, có trần 1000 dòng (§6.5). */
  getAllForLookup: async () => {
    const { rows } = await db.query(
      `SELECT ${COLUMNS} FROM ${TABLE} ORDER BY ttlt_ma ASC LIMIT 1000`
    );
    return rows;
  },

  getById: async (id) => {
    const { rows } = await db.query(`SELECT ${COLUMNS} FROM ${TABLE} WHERE ttlt_ma = $1`, [id]);
    return rows[0] || null;
  },

  insert: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO ${TABLE} (ttlt_ma, ttlt_ten, ttlt_mota, ttlt_icon)
       VALUES ($1, $2, $3, $4) RETURNING ${COLUMNS}`,
      [data.ttlt_ma, data.ttlt_ten, data.ttlt_mota ?? null, data.ttlt_icon ?? null]
    );
    return rows[0];
  },

  update: async (id, data) => {
    const { rows } = await db.query(
      `UPDATE ${TABLE} SET ttlt_ten = $1, ttlt_mota = $2, ttlt_icon = COALESCE($3, ttlt_icon)
        WHERE ttlt_ma = $4 RETURNING ${COLUMNS}`,
      [data.ttlt_ten, data.ttlt_mota ?? null, data.ttlt_icon ?? null, id]
    );
    return rows[0] || null;
  },

  remove: async (id) => {
    const { rows } = await db.query(
      `DELETE FROM ${TABLE} WHERE ttlt_ma = $1 RETURNING ttlt_ma, ttlt_icon`,
      [id]
    );
    return rows[0] || null;
  },
};

module.exports = TrangThaiLichTrinhModel;
