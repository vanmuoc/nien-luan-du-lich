// src/models/san/loaiDichVuKSModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');

const TABLE = 'loaidichvuks';
const COLUMNS = 'ldvks_ma, ldvks_ten, ldvks_mota';

const buildWhere = (keyword) =>
  keyword ? ' WHERE (ldvks_ten ILIKE $1 OR ldvks_ma ILIKE $1)' : '';

const LoaiDichVuKSModel = {
  /** Danh sách phân trang phía server (PERF-07). */
  getPage: async ({ limit, offset, q }) => {
    const keyword = likePattern(q);
    const params = keyword ? [keyword] : [];
    const where = buildWhere(keyword);

    const [items, count] = await Promise.all([
      db.query(
        `SELECT ${COLUMNS} FROM ${TABLE}${where}
          ORDER BY ldvks_ma ASC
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
      `SELECT ${COLUMNS} FROM ${TABLE} ORDER BY ldvks_ma ASC LIMIT 1000`
    );
    return rows;
  },

  getById: async (id) => {
    const { rows } = await db.query(`SELECT ${COLUMNS} FROM ${TABLE} WHERE ldvks_ma = $1`, [id]);
    return rows[0] || null;
  },

  insert: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO ${TABLE} (ldvks_ma, ldvks_ten, ldvks_mota)
       VALUES ($1, $2, $3) RETURNING ${COLUMNS}`,
      [data.ldvks_ma, data.ldvks_ten, data.ldvks_mota ?? null]
    );
    return rows[0];
  },

  update: async (id, data) => {
    const { rows } = await db.query(
      `UPDATE ${TABLE} SET ldvks_ten = $1, ldvks_mota = $2
        WHERE ldvks_ma = $3 RETURNING ${COLUMNS}`,
      [data.ldvks_ten, data.ldvks_mota ?? null, id]
    );
    return rows[0] || null;
  },

  remove: async (id) => {
    const { rows } = await db.query(
      `DELETE FROM ${TABLE} WHERE ldvks_ma = $1 RETURNING ldvks_ma`,
      [id]
    );
    return rows[0] || null;
  },
};

module.exports = LoaiDichVuKSModel;
