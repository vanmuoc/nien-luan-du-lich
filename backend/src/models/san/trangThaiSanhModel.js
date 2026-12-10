// src/models/san/trangThaiSanhModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');

const TABLE = 'trangthaisanh';
const COLUMNS = 'tts_ma, tts_ten, tts_mota';

const buildWhere = (keyword) =>
  keyword ? ' WHERE (tts_ten ILIKE $1 OR tts_ma ILIKE $1)' : '';

const TrangThaiSanhModel = {
  /** Danh sách phân trang phía server (PERF-07). */
  getPage: async ({ limit, offset, q }) => {
    const keyword = likePattern(q);
    const params = keyword ? [keyword] : [];
    const where = buildWhere(keyword);

    const [items, count] = await Promise.all([
      db.query(
        `SELECT ${COLUMNS} FROM ${TABLE}${where}
          ORDER BY tts_ma ASC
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
      `SELECT ${COLUMNS} FROM ${TABLE} ORDER BY tts_ma ASC LIMIT 1000`
    );
    return rows;
  },

  getById: async (id) => {
    const { rows } = await db.query(`SELECT ${COLUMNS} FROM ${TABLE} WHERE tts_ma = $1`, [id]);
    return rows[0] || null;
  },

  insert: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO ${TABLE} (tts_ma, tts_ten, tts_mota)
       VALUES ($1, $2, $3) RETURNING ${COLUMNS}`,
      [data.tts_ma, data.tts_ten, data.tts_mota ?? null]
    );
    return rows[0];
  },

  update: async (id, data) => {
    const { rows } = await db.query(
      `UPDATE ${TABLE} SET tts_ten = $1, tts_mota = $2
        WHERE tts_ma = $3 RETURNING ${COLUMNS}`,
      [data.tts_ten, data.tts_mota ?? null, id]
    );
    return rows[0] || null;
  },

  remove: async (id) => {
    const { rows } = await db.query(
      `DELETE FROM ${TABLE} WHERE tts_ma = $1 RETURNING tts_ma`,
      [id]
    );
    return rows[0] || null;
  },
};

module.exports = TrangThaiSanhModel;
