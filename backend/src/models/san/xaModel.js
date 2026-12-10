// src/models/san/xaModel.js
const db = require('../../config/db');

const LOOKUP_LIMIT = 1000;

/** Ghép điều kiện WHERE từ các filter, trả kèm mảng tham số. */
function buildFilter({ th_ma: thMa, q }) {
  const conditions = [];
  const params = [];

  if (thMa) {
    params.push(thMa);
    conditions.push(`th_ma = $${params.length}`);
  }
  if (q) {
    params.push(`%${q}%`);
    conditions.push(`xa_ten ILIKE $${params.length}`);
  }

  return {
    params,
    where: conditions.length ? `WHERE ${conditions.join(' AND ')}` : '',
  };
}

const XaModel = {
  /**
   * Một trang xã + tổng số dòng theo cùng bộ lọc (PERF-07).
   * @param {{limit:number, offset:number, th_ma:string|null, q:string|null}} params
   * @returns {Promise<{items:object[], total:number}>}
   */
  getPage: async ({ limit, offset, th_ma, q }) => {
    const { params, where } = buildFilter({ th_ma, q });

    const [rowsResult, countResult] = await Promise.all([
      db.query(
        `SELECT xa_ma, xa_ten, xa_gps, th_ma
           FROM xa
           ${where}
          ORDER BY xa_ten ASC, xa_ma ASC
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
      db.query(`SELECT COUNT(*)::int AS total FROM xa ${where}`, params),
    ]);

    return { items: rowsResult.rows, total: countResult.rows[0].total };
  },

  /** Tra cứu xã theo tỉnh cho dropdown: luôn có LIMIT cứng (§6.5). */
  getAllByTinh: async (thMa) => {
    const result = await db.query(
      `SELECT xa_ma, xa_ten, th_ma
         FROM xa
        WHERE th_ma = $1
        ORDER BY xa_ten ASC, xa_ma ASC
        LIMIT $2`,
      [thMa, LOOKUP_LIMIT]
    );
    return result.rows;
  },

  getById: async (id) => {
    const result = await db.query(
      'SELECT xa_ma, xa_ten, xa_gps, th_ma FROM xa WHERE xa_ma = $1',
      [id]
    );
    return result.rows[0];
  },

  insert: async (data, client = db) => {
    const result = await client.query(
      `INSERT INTO xa (xa_ma, xa_ten, xa_gps, th_ma)
       VALUES ($1, $2, $3, $4)
       RETURNING xa_ma, xa_ten, xa_gps, th_ma`,
      [data.xa_ma, data.xa_ten, data.xa_gps, data.th_ma]
    );
    return result.rows[0];
  },

  update: async (id, data) => {
    const result = await db.query(
      `UPDATE xa
          SET xa_ten = $1, xa_gps = $2, th_ma = $3
        WHERE xa_ma = $4
        RETURNING xa_ma, xa_ten, xa_gps, th_ma`,
      [data.xa_ten, data.xa_gps, data.th_ma, id]
    );
    return result.rows[0];
  },

  remove: async (id) => {
    const result = await db.query(
      'DELETE FROM xa WHERE xa_ma = $1 RETURNING xa_ma',
      [id]
    );
    return result.rows[0];
  },
};

module.exports = XaModel;
