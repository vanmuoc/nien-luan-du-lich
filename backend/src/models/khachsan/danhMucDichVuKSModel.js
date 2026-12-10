// src/models/khachsan/danhMucDichVuKSModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');

const TABLE = 'danhmucdichvuks';
const COLUMNS = 'dmdvks_ma, dmdvks_ten, dmdvks_mota, dmdvks_icon, dmdvks_danhgia, ks_ma';

/**
 * Danh mục dịch vụ của một khách sạn. Chỉ SQL + map row (BE-MD-01).
 * `dmdvks_danhgia` do hệ thống tính, không nhận từ client.
 */
const DanhMucDichVuKSModel = {
  getByKsMa: async (ksMa) => {
    const { rows } = await db.query(
      `SELECT ${COLUMNS} FROM ${TABLE} WHERE ks_ma = $1 ORDER BY dmdvks_ma ASC LIMIT 1000`,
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
      ? 'WHERE ks_ma = $1 AND (dmdvks_ten ILIKE $2 OR dmdvks_ma ILIKE $2)'
      : 'WHERE ks_ma = $1';

    const [items, count] = await Promise.all([
      db.query(
        `SELECT ${COLUMNS} FROM ${TABLE} ${where}
          ORDER BY dmdvks_ma ASC
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
      db.query(`SELECT COUNT(*)::int AS total FROM ${TABLE} ${where}`, params),
    ]);

    return { items: items.rows, total: count.rows[0].total };
  },

  getById: async (id) => {
    const { rows } = await db.query(
      `SELECT ${COLUMNS} FROM ${TABLE} WHERE dmdvks_ma = $1`,
      [id]
    );
    return rows[0] || null;
  },

  /** Danh mục thuộc khách sạn đang đăng nhập (BE-AUTH-10). */
  findOwned: async (id, ksMa) => {
    const { rows } = await db.query(
      `SELECT ${COLUMNS} FROM ${TABLE} WHERE dmdvks_ma = $1 AND ks_ma = $2`,
      [id, ksMa]
    );
    return rows[0] || null;
  },

  insert: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO ${TABLE} (dmdvks_ma, dmdvks_ten, dmdvks_mota, dmdvks_icon, ks_ma)
       VALUES ($1, $2, $3, $4, $5) RETURNING ${COLUMNS}`,
      [data.dmdvks_ma, data.dmdvks_ten, data.dmdvks_mota ?? null, data.dmdvks_icon ?? null, data.ks_ma]
    );
    return rows[0];
  },

  update: async (id, data) => {
    const { rows } = await db.query(
      `UPDATE ${TABLE} SET dmdvks_ten = $1, dmdvks_mota = $2, dmdvks_icon = $3
        WHERE dmdvks_ma = $4 RETURNING ${COLUMNS}`,
      [data.dmdvks_ten, data.dmdvks_mota ?? null, data.dmdvks_icon ?? null, id]
    );
    return rows[0] || null;
  },

  remove: async (id) => {
    const { rows } = await db.query(
      `DELETE FROM ${TABLE} WHERE dmdvks_ma = $1 RETURNING dmdvks_ma, dmdvks_icon`,
      [id]
    );
    return rows[0] || null;
  },
};

module.exports = DanhMucDichVuKSModel;
