// src/models/khachsan/danhMucPhongModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');

const TABLE = 'danhmucphong';

/**
 * Điểm đánh giá danh mục = trung bình số sao từ review thật của các phòng thuộc danh mục
 * (`danhgiaphong.dgp_sao`). Chưa có review thì null. Hệ thống tự tính, không lưu sẵn,
 * không nhận từ client.
 */
const RATING_SQL = `(
    SELECT ROUND(AVG(g.dgp_sao)::numeric, 1)::float8
      FROM danhgiaphong g
      JOIN phong p ON p.phong_ma = g.phong_ma
     WHERE p.dmp_ma = d.dmp_ma
       AND g.dgp_sao IS NOT NULL
  ) AS dmp_danhgia`;

const COLUMNS = `d.dmp_ma, d.dmp_ten, d.dmp_mota, d.dmp_icon, ${RATING_SQL}, d.ks_ma`;

/**
 * Danh mục phòng của một khách sạn. Chỉ SQL + map row (BE-MD-01).
 * `dmp_danhgia` do hệ thống tính, không nhận từ client.
 */
const DanhMucPhongModel = {
  getByKsMa: async (ksMa) => {
    const { rows } = await db.query(
      `SELECT ${COLUMNS} FROM ${TABLE} d WHERE d.ks_ma = $1 ORDER BY d.dmp_ma ASC LIMIT 1000`,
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
      ? 'WHERE d.ks_ma = $1 AND (d.dmp_ten ILIKE $2 OR d.dmp_ma ILIKE $2)'
      : 'WHERE d.ks_ma = $1';

    const [items, count] = await Promise.all([
      db.query(
        `SELECT ${COLUMNS} FROM ${TABLE} d ${where}
          ORDER BY d.dmp_ma ASC
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
      db.query(`SELECT COUNT(*)::int AS total FROM ${TABLE} d ${where}`, params),
    ]);

    return { items: items.rows, total: count.rows[0].total };
  },

  getById: async (id, client = db) => {
    const { rows } = await client.query(
      `SELECT ${COLUMNS} FROM ${TABLE} d WHERE d.dmp_ma = $1`,
      [id]
    );
    return rows[0] || null;
  },

  /** Danh mục thuộc khách sạn đang đăng nhập (BE-AUTH-10). */
  findOwned: async (id, ksMa) => {
    const { rows } = await db.query(
      `SELECT ${COLUMNS} FROM ${TABLE} d WHERE d.dmp_ma = $1 AND d.ks_ma = $2`,
      [id, ksMa]
    );
    return rows[0] || null;
  },

  insert: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO ${TABLE} (dmp_ma, dmp_ten, dmp_mota, dmp_icon, ks_ma)
       VALUES ($1, $2, $3, $4, $5) RETURNING dmp_ma`,
      [data.dmp_ma, data.dmp_ten, data.dmp_mota ?? null, data.dmp_icon ?? null, data.ks_ma]
    );
    // Danh mục mới chưa có phòng nên điểm đánh giá = null (hệ thống tính khi có phòng).
    return DanhMucPhongModel.getById(rows[0].dmp_ma, client);
  },

  update: async (id, data) => {
    const { rowCount } = await db.query(
      `UPDATE ${TABLE} SET dmp_ten = $1, dmp_mota = $2, dmp_icon = $3
        WHERE dmp_ma = $4`,
      [data.dmp_ten, data.dmp_mota ?? null, data.dmp_icon ?? null, id]
    );
    if (!rowCount) return null;
    return DanhMucPhongModel.getById(id);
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
