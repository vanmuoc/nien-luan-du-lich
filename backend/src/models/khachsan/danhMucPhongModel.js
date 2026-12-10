// src/models/khachsan/danhMucPhongModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');

const TABLE = 'danhmucphong';
const COLUMNS = 'dmp_ma, dmp_ten, dmp_mota, dmp_icon, dmp_danhgia, ks_ma';

/**
 * Danh mục phòng của một khách sạn. Chỉ SQL + map row (BE-MD-01).
 * `dmp_danhgia` do hệ thống tính, không nhận từ client.
 */
const DanhMucPhongModel = {
  getByKsMa: async (ksMa) => {
    const { rows } = await db.query(
      `SELECT ${COLUMNS} FROM ${TABLE} WHERE ks_ma = $1 ORDER BY dmp_ma ASC LIMIT 1000`,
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
      ? 'WHERE ks_ma = $1 AND (dmp_ten ILIKE $2 OR dmp_ma ILIKE $2)'
      : 'WHERE ks_ma = $1';

    const [items, count] = await Promise.all([
      db.query(
        `SELECT ${COLUMNS} FROM ${TABLE} ${where}
          ORDER BY dmp_ma ASC
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
      db.query(`SELECT COUNT(*)::int AS total FROM ${TABLE} ${where}`, params),
    ]);

    return { items: items.rows, total: count.rows[0].total };
  },

  getById: async (id) => {
    const { rows } = await db.query(`SELECT ${COLUMNS} FROM ${TABLE} WHERE dmp_ma = $1`, [id]);
    return rows[0] || null;
  },

  /** Danh mục thuộc khách sạn đang đăng nhập (BE-AUTH-10). */
  findOwned: async (id, ksMa) => {
    const { rows } = await db.query(
      `SELECT ${COLUMNS} FROM ${TABLE} WHERE dmp_ma = $1 AND ks_ma = $2`,
      [id, ksMa]
    );
    return rows[0] || null;
  },

  insert: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO ${TABLE} (dmp_ma, dmp_ten, dmp_mota, dmp_icon, ks_ma)
       VALUES ($1, $2, $3, $4, $5) RETURNING ${COLUMNS}`,
      [data.dmp_ma, data.dmp_ten, data.dmp_mota ?? null, data.dmp_icon ?? null, data.ks_ma]
    );
    return rows[0];
  },

  update: async (id, data) => {
    const { rows } = await db.query(
      `UPDATE ${TABLE} SET dmp_ten = $1, dmp_mota = $2, dmp_icon = $3
        WHERE dmp_ma = $4 RETURNING ${COLUMNS}`,
      [data.dmp_ten, data.dmp_mota ?? null, data.dmp_icon ?? null, id]
    );
    return rows[0] || null;
  },

  remove: async (id) => {
    const { rows } = await db.query(
      `DELETE FROM ${TABLE} WHERE dmp_ma = $1 RETURNING dmp_ma, dmp_icon`,
      [id]
    );
    return rows[0] || null;
  },
};

module.exports = DanhMucPhongModel;
