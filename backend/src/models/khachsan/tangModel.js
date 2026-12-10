// src/models/khachsan/tangModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');

const TABLE = 'tang';
const COLUMNS = 'tang_stt, tang_ten, khu_ma, thu_tu';

/**
 * Tầng thuộc một khu. Chỉ SQL + map row (BE-MD-01).
 */
const TangModel = {
  getByKhuMa: async (khuMa) => {
    const { rows } = await db.query(
      `SELECT ${COLUMNS} FROM ${TABLE}
        WHERE khu_ma = $1
        ORDER BY thu_tu ASC, tang_ten ASC
        LIMIT 1000`,
      [khuMa]
    );
    return rows;
  },

  /** Danh sách phân trang phía server theo khu (PERF-07, FE-PAG-01). */
  getPage: async ({ khuMa, limit, offset, q }) => {
    const keyword = likePattern(q);
    const params = [khuMa];
    if (keyword) params.push(keyword);
    const where = keyword
      ? 'WHERE khu_ma = $1 AND (tang_ten ILIKE $2 OR tang_stt ILIKE $2)'
      : 'WHERE khu_ma = $1';

    const [items, count] = await Promise.all([
      db.query(
        `SELECT ${COLUMNS} FROM ${TABLE} ${where}
          ORDER BY thu_tu ASC, tang_ten ASC
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
      db.query(`SELECT COUNT(*)::int AS total FROM ${TABLE} ${where}`, params),
    ]);

    return { items: items.rows, total: count.rows[0].total };
  },

  getById: async (id) => {
    const { rows } = await db.query(`SELECT ${COLUMNS} FROM ${TABLE} WHERE tang_stt = $1`, [id]);
    return rows[0] || null;
  },

  /** Tầng thuộc khách sạn đang đăng nhập (đi qua khu, BE-AUTH-10). */
  findOwned: async (id, ksMa) => {
    const { rows } = await db.query(
      `SELECT t.tang_stt, t.tang_ten, t.khu_ma, t.thu_tu
         FROM ${TABLE} t
         JOIN khu k ON k.khu_ma = t.khu_ma
        WHERE t.tang_stt = $1 AND k.ks_ma = $2`,
      [id, ksMa]
    );
    return rows[0] || null;
  },

  getMaxThuTu: async (khuMa) => {
    const { rows } = await db.query(
      `SELECT COALESCE(MAX(thu_tu), 0)::int AS max_thu_tu FROM ${TABLE} WHERE khu_ma = $1`,
      [khuMa]
    );
    return rows[0].max_thu_tu;
  },

  /** Tên tầng đã tồn tại trong khu chưa (bỏ qua chính nó khi sửa). */
  existsName: async (khuMa, ten, excludeId = null) => {
    const { rows } = await db.query(
      `SELECT 1 FROM ${TABLE}
        WHERE khu_ma = $1 AND tang_ten = $2 AND ($3::varchar IS NULL OR tang_stt <> $3)
        LIMIT 1`,
      [khuMa, ten, excludeId]
    );
    return rows.length > 0;
  },

  insert: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO ${TABLE} (tang_stt, tang_ten, khu_ma, thu_tu)
       VALUES ($1, $2, $3, $4) RETURNING ${COLUMNS}`,
      [data.tang_stt, data.tang_ten, data.khu_ma, data.thu_tu]
    );
    return rows[0];
  },

  /** Thêm nhiều tầng trong một câu INSERT (không nối chuỗi giá trị). */
  insertMany: async (items, client = db) => {
    const values = [];
    const params = [];
    items.forEach((item, index) => {
      const base = index * 4;
      values.push(`($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4})`);
      params.push(item.tang_stt, item.tang_ten, item.khu_ma, item.thu_tu);
    });

    const { rows } = await client.query(
      `INSERT INTO ${TABLE} (tang_stt, tang_ten, khu_ma, thu_tu)
       VALUES ${values.join(', ')} RETURNING ${COLUMNS}`,
      params
    );
    return rows;
  },

  update: async (id, data) => {
    const { rows } = await db.query(
      `UPDATE ${TABLE} SET tang_ten = $1 WHERE tang_stt = $2 RETURNING ${COLUMNS}`,
      [data.tang_ten, id]
    );
    return rows[0] || null;
  },

  updateOrder: async (id, thuTu) => {
    const { rows } = await db.query(
      `UPDATE ${TABLE} SET thu_tu = $1 WHERE tang_stt = $2 RETURNING ${COLUMNS}`,
      [thuTu, id]
    );
    return rows[0] || null;
  },

  remove: async (id) => {
    const { rows } = await db.query(
      `DELETE FROM ${TABLE} WHERE tang_stt = $1 RETURNING tang_stt`,
      [id]
    );
    return rows[0] || null;
  },
};

module.exports = TangModel;
