// src/models/khachsan/khachSanModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');

const PROFILE_COLUMNS = `
  ks_ma, ks_ten, ks_email, ks_sdt, ks_ts_tang, ks_ts_phong,
  ks_danhgia, ks_theodoi, dc_ma
`;

const KhachSanModel = {
  findByEmail: async (email) => {
    const { rows } = await db.query('SELECT * FROM khachsan WHERE ks_email = $1', [email]);
    return rows[0] || null;
  },

  /** Mã khách sạn lớn nhất theo phần số (KS00000001). */
  getLatestMa: async () => {
    const { rows } = await db.query(
      `SELECT ks_ma FROM khachsan
        ORDER BY CAST(SUBSTRING(ks_ma FROM '\\d+$') AS INTEGER) DESC
        LIMIT 1`
    );
    return rows[0]?.ks_ma || null;
  },

  createSan: async (data) => {
    const { rows } = await db.query(
      `INSERT INTO khachsan (ks_ma, ks_ten, ks_email, ks_sdt, ks_hashpass)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ks_ma, ks_ten, ks_email, ks_sdt`,
      [data.ks_ma, data.ks_ten, data.ks_email, data.ks_sdt, data.ks_hashpass]
    );
    return rows[0];
  },

  getById: async (id) => {
    const { rows } = await db.query(
      `SELECT ${PROFILE_COLUMNS} FROM khachsan WHERE ks_ma = $1`,
      [id]
    );
    return rows[0] || null;
  },

  updateProfile: async (id, data) => {
    const { rows } = await db.query(
      `UPDATE khachsan
          SET ks_ten = $1,
              ks_email = $2,
              ks_sdt = $3,
              ks_hashpass = COALESCE($4, ks_hashpass)
        WHERE ks_ma = $5
        RETURNING ${PROFILE_COLUMNS}`,
      [data.ks_ten, data.ks_email, data.ks_sdt, data.ks_hashpass || null, id]
    );
    return rows[0] || null;
  },

  updateAddressId: async (ksMa, dcMa) => {
    const { rows } = await db.query(
      'UPDATE khachsan SET dc_ma = $1 WHERE ks_ma = $2 RETURNING ks_ma, dc_ma',
      [dcMa, ksMa]
    );
    return rows[0] || null;
  },

  getProfileWithAddress: async (id) => {
    const { rows } = await db.query(
      `SELECT k.ks_ma, k.ks_ten, k.ks_email, k.ks_sdt, k.ks_ts_tang, k.ks_ts_phong,
              k.ks_danhgia, k.ks_theodoi, k.dc_ma,
              d.dc_mota, d.dc_gps, x.xa_ten, t.th_ten
         FROM khachsan k
         LEFT JOIN dia_chi d ON k.dc_ma = d.dc_ma
         LEFT JOIN xa x ON d.xa_ma = x.xa_ma
         LEFT JOIN tinh t ON x.th_ma = t.th_ma
        WHERE k.ks_ma = $1`,
      [id]
    );
    return rows[0] || null;
  },

  /** Danh sách khách sạn cho admin, phân trang phía server (PERF-07). */
  getPageForAdmin: async ({ limit, offset, q }) => {
    const params = [];
    let where = '';

    const keyword = likePattern(q);
    if (keyword) {
      params.push(keyword);
      where = `WHERE (k.ks_ten ILIKE $1 OR k.ks_ma ILIKE $1 OR k.ks_email ILIKE $1)`;
    }

    const [items, count] = await Promise.all([
      db.query(
        `SELECT k.ks_ma, k.ks_ten, k.ks_email, k.ks_sdt,
                k.ks_ts_tang, k.ks_ts_phong, k.ks_danhgia, k.ks_theodoi,
                d.dc_mota, d.dc_gps, x.xa_ten, t.th_ten
           FROM khachsan k
           LEFT JOIN dia_chi d ON k.dc_ma = d.dc_ma
           LEFT JOIN xa x ON d.xa_ma = x.xa_ma
           LEFT JOIN tinh t ON x.th_ma = t.th_ma
           ${where}
          ORDER BY k.ks_ten ASC
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
      db.query(`SELECT COUNT(*)::int AS total FROM khachsan k ${where}`, params),
    ]);

    return { items: items.rows, total: count.rows[0].total };
  },
};

module.exports = KhachSanModel;
