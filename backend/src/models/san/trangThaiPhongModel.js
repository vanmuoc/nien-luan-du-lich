// src/models/san/trangThaiPhongModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');

const TABLE = 'trang_thai_phong';
const COLUMNS = 'ttp_ma, ttp_ten';

const buildWhere = (keyword) =>
  keyword ? ' WHERE (ttp_ten ILIKE $1 OR ttp_ma ILIKE $1)' : '';

const TrangThaiPhongModel = {
  /** Danh sách phân trang phía server (PERF-07). */
  getPage: async ({ limit, offset, q }) => {
    const keyword = likePattern(q);
    const params = keyword ? [keyword] : [];
    const where = buildWhere(keyword);

    const [items, count] = await Promise.all([
      db.query(
        `SELECT ${COLUMNS} FROM ${TABLE}${where}
          ORDER BY ttp_ma ASC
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
      `SELECT ${COLUMNS} FROM ${TABLE} ORDER BY ttp_ma ASC LIMIT 1000`
    );
    return rows;
  },

  getById: async (id) => {
    const { rows } = await db.query(`SELECT ${COLUMNS} FROM ${TABLE} WHERE ttp_ma = $1`, [id]);
    return rows[0] || null;
  },

  insert: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO ${TABLE} (ttp_ma, ttp_ten)
       VALUES ($1, $2) RETURNING ${COLUMNS}`,
      [data.ttp_ma, data.ttp_ten]
    );
    return rows[0];
  },

  update: async (id, data) => {
    const { rows } = await db.query(
      `UPDATE ${TABLE} SET ttp_ten = $1
        WHERE ttp_ma = $2 RETURNING ${COLUMNS}`,
      [data.ttp_ten, id]
    );
    return rows[0] || null;
  },

  remove: async (id) => {
    const { rows } = await db.query(
      `DELETE FROM ${TABLE} WHERE ttp_ma = $1 RETURNING ttp_ma`,
      [id]
    );
    return rows[0] || null;
  },
};

module.exports = TrangThaiPhongModel;
