// src/models/khachsan/danhMucDichVuKSModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');

const TABLE = 'danhmucdichvuks';
const COLUMNS = 'dmdvks_ma, dmdvks_ten, dmdvks_mota, dmdvks_icon, dmdvks_danhgia, ks_ma';

// Cột được phép sửa qua PUT (whitelist): sửa từng phần, cột vắng mặt giữ nguyên.
const UPDATE_COLUMNS = ['dmdvks_ten', 'dmdvks_mota', 'dmdvks_icon'];

// Danh sách kèm số dịch vụ đang thuộc danh mục trong phạm vi khách sạn (badge cột trái).
const PAGE_COLUMNS = `t.dmdvks_ma, t.dmdvks_ten, t.dmdvks_mota, t.dmdvks_icon,
  t.dmdvks_danhgia, t.ks_ma,
  (
    SELECT COUNT(*)::int
      FROM dichvuks v
     WHERE v.dmdvks_ma = t.dmdvks_ma
       AND EXISTS (
         SELECT 1 FROM dichvuks_khu dk
           JOIN khu ku ON ku.khu_ma = dk.khu_ma
          WHERE dk.dvks_ma = v.dvks_ma AND ku.ks_ma = t.ks_ma
       )
  ) AS so_dich_vu`;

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
      ? 'WHERE t.ks_ma = $1 AND (t.dmdvks_ten ILIKE $2 OR t.dmdvks_ma ILIKE $2)'
      : 'WHERE t.ks_ma = $1';

    const [items, count] = await Promise.all([
      db.query(
        `SELECT ${PAGE_COLUMNS} FROM ${TABLE} t ${where}
          ORDER BY t.dmdvks_ma ASC
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
      db.query(`SELECT COUNT(*)::int AS total FROM ${TABLE} t ${where}`, params),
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

  /**
   * Sửa từng phần: chỉ ghi các cột client thực sự gửi lên, cột vắng mặt giữ nguyên
   * giá trị đã lưu (trước đây sửa tên làm mất `dmdvks_icon` vì luôn ghi `NULL`).
   * Danh sách cột là whitelist nên tên cột nối vào SQL luôn an toàn (BE-SQL-02).
   */
  update: async (id, data) => {
    const fields = UPDATE_COLUMNS.filter((column) => data[column] !== undefined);
    if (fields.length === 0) return DanhMucDichVuKSModel.getById(id);

    const sets = fields.map((column, index) => `${column} = $${index + 1}`);
    const { rows } = await db.query(
      `UPDATE ${TABLE} SET ${sets.join(', ')}
        WHERE dmdvks_ma = $${fields.length + 1} RETURNING ${COLUMNS}`,
      [...fields.map((column) => data[column]), id]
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
