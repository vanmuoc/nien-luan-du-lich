// src/models/san/nganHangModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');

const TABLE = 'nganhang';
const COLUMNS = 'nhg_ma, nhg_ten, nhg_logo';

/** Điều kiện tìm kiếm dùng chung cho câu đếm và câu lấy dữ liệu. */
const buildWhere = (keyword) =>
  keyword ? ' WHERE (nhg_ten ILIKE $1 OR nhg_ma ILIKE $1)' : '';

const NganHangModel = {
  /** Danh sách phân trang phía server (PERF-07). */
  getPage: async ({ limit, offset, q }) => {
    const keyword = likePattern(q);
    const params = keyword ? [keyword] : [];
    const where = buildWhere(keyword);

    const [items, count] = await Promise.all([
      db.query(
        `SELECT ${COLUMNS} FROM ${TABLE}${where}
          ORDER BY nhg_ma ASC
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
      `SELECT ${COLUMNS} FROM ${TABLE} ORDER BY nhg_ma ASC LIMIT 1000`
    );
    return rows;
  },

  getById: async (id) => {
    const { rows } = await db.query(`SELECT ${COLUMNS} FROM ${TABLE} WHERE nhg_ma = $1`, [id]);
    return rows[0] || null;
  },

  insert: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO ${TABLE} (nhg_ma, nhg_ten, nhg_logo)
       VALUES ($1, $2, $3) RETURNING ${COLUMNS}`,
      [data.nhg_ma, data.nhg_ten, data.nhg_logo ?? null]
    );
    return rows[0];
  },

  update: async (id, data) => {
    const { rows } = await db.query(
      `UPDATE ${TABLE} SET nhg_ten = $1, nhg_logo = COALESCE($2, nhg_logo)
        WHERE nhg_ma = $3 RETURNING ${COLUMNS}`,
      [data.nhg_ten, data.nhg_logo ?? null, id]
    );
    return rows[0] || null;
  },

  remove: async (id) => {
    const { rows } = await db.query(
      `DELETE FROM ${TABLE} WHERE nhg_ma = $1 RETURNING nhg_ma, nhg_logo`,
      [id]
    );
    return rows[0] || null;
  },
};

module.exports = NganHangModel;
