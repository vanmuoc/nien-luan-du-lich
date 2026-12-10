// src/models/san/tinhModel.js
const db = require('../../config/db');

const LOOKUP_LIMIT = 1000;

const TinhModel = {
  /**
   * Một trang tỉnh + tổng số dòng (PERF-07).
   * @param {{limit:number, offset:number, q:string|null}} params
   * @returns {Promise<{items:object[], total:number}>}
   */
  getPage: async ({ limit, offset, q }) => {
    const params = [];
    let where = '';
    if (q) {
      params.push(`%${q}%`);
      where = `WHERE th_ten ILIKE $${params.length}`;
    }

    const [rowsResult, countResult] = await Promise.all([
      db.query(
        `SELECT th_ma, th_ten, th_gps
           FROM tinh
           ${where}
          ORDER BY th_ma ASC
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
      db.query(`SELECT COUNT(*)::int AS total FROM tinh ${where}`, params),
    ]);

    return { items: rowsResult.rows, total: countResult.rows[0].total };
  },

  /** Bảng tra cứu nhỏ (34 tỉnh): luôn có LIMIT cứng (§6.5). */
  getAllForLookup: async () => {
    const result = await db.query(
      `SELECT th_ma, th_ten
         FROM tinh
        ORDER BY th_ten ASC
        LIMIT $1`,
      [LOOKUP_LIMIT]
    );
    return result.rows;
  },

  getById: async (id) => {
    const result = await db.query(
      'SELECT th_ma, th_ten, th_gps FROM tinh WHERE th_ma = $1',
      [id]
    );
    return result.rows[0];
  },

  insert: async (data, client = db) => {
    const result = await client.query(
      `INSERT INTO tinh (th_ma, th_ten, th_gps)
       VALUES ($1, $2, $3)
       RETURNING th_ma, th_ten, th_gps`,
      [data.th_ma, data.th_ten, data.th_gps]
    );
    return result.rows[0];
  },

  update: async (id, data) => {
    const result = await db.query(
      `UPDATE tinh
          SET th_ten = $1, th_gps = $2
        WHERE th_ma = $3
        RETURNING th_ma, th_ten, th_gps`,
      [data.th_ten, data.th_gps, id]
    );
    return result.rows[0];
  },

  remove: async (id) => {
    const result = await db.query(
      'DELETE FROM tinh WHERE th_ma = $1 RETURNING th_ma',
      [id]
    );
    return result.rows[0];
  },
};

module.exports = TinhModel;
