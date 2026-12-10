// src/models/san/nganhDichVuModel.js
const db = require('../../config/db');

const COLUMNS = 'ndv_ma, ndv_ten, ndv_mota, ndv_icon, ndv_cha';
const MAX_ROWS = 1000;

const NganhDichVuModel = {
  /**
   * Cây ngành dịch vụ kèm mức phí gần nhất của một sàn.
   * Cây nhỏ (<200 dòng) nên không phân trang, nhưng vẫn có LIMIT cứng (§6.5).
   */
  getTreeBySan: async (stmdtlMa) => {
    const { rows } = await db.query(
      `WITH RECURSIVE tree AS (
         SELECT ndv_ma, ndv_ten, ndv_mota, ndv_icon, ndv_cha,
                1 AS level, ndv_ma::text AS path
           FROM nganhdichvu
          WHERE ndv_cha IS NULL
         UNION ALL
         SELECT c.ndv_ma, c.ndv_ten, c.ndv_mota, c.ndv_icon, c.ndv_cha,
                t.level + 1, t.path || ' > ' || c.ndv_ma
           FROM nganhdichvu c
           JOIN tree t ON c.ndv_cha = t.ndv_ma
          WHERE t.level < 5
       )
       SELECT t.ndv_ma, t.ndv_ten, t.ndv_mota, t.ndv_icon, t.ndv_cha, t.level,
              f.pcks_phantram,
              NOT EXISTS (SELECT 1 FROM nganhdichvu c WHERE c.ndv_cha = t.ndv_ma) AS is_leaf
         FROM tree t
         LEFT JOIN LATERAL (
           SELECT pcks_phantram
             FROM phichieckhausan
            WHERE ndv_ma = t.ndv_ma AND stmdtl_ma = $1
            ORDER BY pcks_thoidiem DESC
            LIMIT 1
         ) f ON TRUE
        ORDER BY t.path
        LIMIT ${MAX_ROWS}`,
      [stmdtlMa]
    );
    return rows;
  },

  getAllForLookup: async () => {
    const { rows } = await db.query(
      `SELECT ${COLUMNS} FROM nganhdichvu ORDER BY ndv_ten ASC LIMIT ${MAX_ROWS}`
    );
    return rows;
  },

  getLeafNodes: async () => {
    const { rows } = await db.query(
      `SELECT ndv_ma, ndv_ten
         FROM nganhdichvu
        WHERE ndv_ma NOT IN (
          SELECT DISTINCT ndv_cha FROM nganhdichvu WHERE ndv_cha IS NOT NULL
        )
        ORDER BY ndv_ten ASC
        LIMIT ${MAX_ROWS}`
    );
    return rows;
  },

  getById: async (id) => {
    const { rows } = await db.query(
      `SELECT ${COLUMNS} FROM nganhdichvu WHERE ndv_ma = $1`,
      [id]
    );
    return rows[0] || null;
  },

  /** Cấp của một node (gốc = 1); null nếu không tồn tại. */
  getLevel: async (id) => {
    const { rows } = await db.query(
      `WITH RECURSIVE up AS (
         SELECT ndv_ma, ndv_cha, 1 AS level FROM nganhdichvu WHERE ndv_ma = $1
         UNION ALL
         SELECT c.ndv_ma, c.ndv_cha, u.level + 1
           FROM nganhdichvu c JOIN up u ON u.ndv_cha = c.ndv_ma
       )
       SELECT MAX(level)::int AS level FROM up`,
      [id]
    );
    return rows[0]?.level ?? null;
  },

  /** `true` nếu node còn ngành con (chặn xoá để không mồ côi dữ liệu). */
  hasChildren: async (id) => {
    const { rows } = await db.query(
      'SELECT EXISTS (SELECT 1 FROM nganhdichvu WHERE ndv_cha = $1) AS found',
      [id]
    );
    return rows[0].found;
  },

  /** Chiều cao cây con tính từ node (node lá = 1). */
  getSubtreeHeight: async (id) => {
    const { rows } = await db.query(
      `WITH RECURSIVE down AS (
         SELECT ndv_ma, 1 AS level FROM nganhdichvu WHERE ndv_ma = $1
         UNION ALL
         SELECT c.ndv_ma, d.level + 1
           FROM nganhdichvu c JOIN down d ON c.ndv_cha = d.ndv_ma
       )
       SELECT COALESCE(MAX(level), 0)::int AS height FROM down`,
      [id]
    );
    return rows[0].height;
  },

  /** `true` nếu `nodeId` nằm trong cây con của `ancestorId`. */
  isDescendant: async (ancestorId, nodeId) => {
    const { rows } = await db.query(
      `WITH RECURSIVE down AS (
         SELECT ndv_ma FROM nganhdichvu WHERE ndv_ma = $1
         UNION ALL
         SELECT c.ndv_ma FROM nganhdichvu c JOIN down d ON c.ndv_cha = d.ndv_ma
       )
       SELECT EXISTS (SELECT 1 FROM down WHERE ndv_ma = $2) AS found`,
      [ancestorId, nodeId]
    );
    return rows[0].found;
  },

  insert: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO nganhdichvu (ndv_ma, ndv_ten, ndv_mota, ndv_icon, ndv_cha)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${COLUMNS}`,
      [data.ndv_ma, data.ndv_ten, data.ndv_mota ?? null, data.ndv_icon ?? null, data.ndv_cha ?? null]
    );
    return rows[0];
  },

  update: async (id, data) => {
    const { rows } = await db.query(
      `UPDATE nganhdichvu
          SET ndv_ten = $1, ndv_mota = $2, ndv_icon = $3, ndv_cha = $4
        WHERE ndv_ma = $5
        RETURNING ${COLUMNS}`,
      [data.ndv_ten, data.ndv_mota ?? null, data.ndv_icon ?? null, data.ndv_cha ?? null, id]
    );
    return rows[0] || null;
  },

  remove: async (id, client) => {
    await client.query('DELETE FROM phichieckhausan WHERE ndv_ma = $1', [id]);
    const { rows } = await client.query(
      'DELETE FROM nganhdichvu WHERE ndv_ma = $1 RETURNING ndv_ma',
      [id]
    );
    return rows[0] || null;
  },
};

module.exports = NganhDichVuModel;
