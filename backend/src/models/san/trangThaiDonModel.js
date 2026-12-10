// src/models/san/trangThaiDonModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');

const TABLE = 'trangthaidon';
const COLUMNS = 'ttd_ma, ttd_ten, ttd_mota';

const TrangThaiDonModel = {
  /** Danh sách phân trang phía server (PERF-07). */
  getPage: async ({ limit, offset, q }) => {
    const params = [];
    const keyword = likePattern(q);
    const where = keyword ? ' WHERE ttd_ten ILIKE $1' : '';
    if (keyword) params.push(keyword);

    const [items, count] = await Promise.all([
      db.query(
        `SELECT ${COLUMNS} FROM ${TABLE}${where}
          ORDER BY ttd_ma ASC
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
      `SELECT ${COLUMNS} FROM ${TABLE} ORDER BY ttd_ma ASC LIMIT 1000`
    );
    return rows;
  },

  getById: async (id) => {
    const { rows } = await db.query(`SELECT ${COLUMNS} FROM ${TABLE} WHERE ttd_ma = $1`, [id]);
    return rows[0] || null;
  },

  insert: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO ${TABLE} (ttd_ma, ttd_ten, ttd_mota)
       VALUES ($1, $2, $3) RETURNING ${COLUMNS}`,
      [data.ttd_ma, data.ttd_ten, data.ttd_mota]
    );
    return rows[0];
  },

  update: async (id, data) => {
    const { rows } = await db.query(
      `UPDATE ${TABLE} SET ttd_ten = $1, ttd_mota = $2
        WHERE ttd_ma = $3 RETURNING ${COLUMNS}`,
      [data.ttd_ten, data.ttd_mota, id]
    );
    return rows[0] || null;
  },

  remove: async (id) => {
    const { rows } = await db.query(
      `DELETE FROM ${TABLE} WHERE ttd_ma = $1 RETURNING ttd_ma`,
      [id]
    );
    return rows[0] || null;
  },
};

module.exports = TrangThaiDonModel;
