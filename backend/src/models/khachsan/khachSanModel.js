// src/models/khachsan/khachSanModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');

const PROFILE_COLUMNS = `
  ks_ma, ks_ten, ks_email, ks_sdt, ks_ts_tang, ks_ts_phong,
  ks_danhgia, ks_theodoi, dc_ma
`;

const LOOKUP_LIMIT = 500;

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
  getPageForAdmin: async ({ limit, offset, q, th_ma: thMa, xa_ma: xaMa }) => {
    const params = [];
    const clauses = [];

    const keyword = likePattern(q);
    if (keyword) {
      params.push(keyword);
      clauses.push(
        `(k.ks_ten ILIKE $${params.length} OR k.ks_ma ILIKE $${params.length} OR k.ks_email ILIKE $${params.length})`
      );
    }

    // Lọc địa lý: khachsan.dc_ma -> dia_chi.xa_ma -> xa.th_ma
    if (thMa) {
      params.push(thMa);
      clauses.push(
        `EXISTS (
           SELECT 1
             FROM dia_chi dc
             JOIN xa x ON x.xa_ma = dc.xa_ma
            WHERE dc.dc_ma = k.dc_ma
              AND x.th_ma = $${params.length}
         )`
      );
    }
    if (xaMa) {
      params.push(xaMa);
      clauses.push(
        `EXISTS (
           SELECT 1
             FROM dia_chi dc
            WHERE dc.dc_ma = k.dc_ma
              AND dc.xa_ma = $${params.length}
         )`
      );
    }

    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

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

  /** Bảng tra cứu khách sạn theo xã cho dropdown - luôn có LIMIT cứng (§6.5). */
  getAllForLookup: async ({ xa_ma: xaMa }) => {
    const { rows } = await db.query(
      `SELECT k.ks_ma, k.ks_ten, d.xa_ma
         FROM khachsan k
         JOIN dia_chi d ON d.dc_ma = k.dc_ma
        WHERE d.xa_ma = $1
        ORDER BY k.ks_ten ASC, k.ks_ma ASC
        LIMIT $2`,
      [xaMa, LOOKUP_LIMIT]
    );
    return rows;
  },

  /** Có khách sạn với mã này không? Dùng để chặn bộ lọc thống kê của sàn. */
  exists: async (ksMa) => {
    const { rows } = await db.query('SELECT 1 AS co FROM khachsan WHERE ks_ma = $1', [ksMa]);
    return rows.length > 0;
  },

  /**
   * Bảng tra cứu **mọi** khách sạn (mã + tên) cho bộ lọc thống kê của sàn.
   * `LIMIT` cứng để dropdown không phình (§6.5, FE-PAG-04).
   */
  getLookupAll: async () => {
    const { rows } = await db.query(
      `SELECT ks_ma AS ma, ks_ten AS ten
         FROM khachsan
        ORDER BY ks_ten ASC, ks_ma ASC
        LIMIT $1`,
      [LOOKUP_LIMIT]
    );
    return rows;
  },
};

module.exports = KhachSanModel;
