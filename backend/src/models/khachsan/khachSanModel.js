const db = require('../../config/db');

const KhachSanModel = {
  findByEmail: async (email) => {
    const query = 'SELECT * FROM KhachSan WHERE KS_Email = $1';
    const result = await db.query(query, [email]);
    return result.rows[0];
  },

  // ✅ FIX #5: Postgres trả key lowercase → phải dùng ks_ma
  getLatestMa: async () => {
    const query = `
      SELECT KS_Ma FROM KhachSan
      ORDER BY CAST(SUBSTRING(KS_Ma FROM 3) AS INTEGER) DESC
      LIMIT 1
    `;
    const result = await db.query(query);
    return result.rows[0] ? result.rows[0].ks_ma : null;   // ← FIX
  },

  createSan: async (data) => {
    const query = `
      INSERT INTO KhachSan (KS_Ma, KS_Ten, KS_Email, KS_SDT, KS_HashPass)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING KS_Ma, KS_Ten, KS_Email, KS_SDT
    `;
    const values = [data.KS_Ma, data.KS_Ten, data.KS_Email, data.KS_SDT, data.KS_HashPass];
    const result = await db.query(query, values);
    return result.rows[0];
  },

  getById: async (id) => {
    const query = 'SELECT * FROM KhachSan WHERE KS_Ma = $1';
    const result = await db.query(query, [id]);
    return result.rows[0];
  },

  updateProfile: async (id, data) => {
    const query = `
      UPDATE KhachSan
      SET KS_Ten = $1, KS_Email = $2, KS_SDT = $3, KS_HashPass = COALESCE($4, KS_HashPass)
      WHERE KS_Ma = $5
      RETURNING KS_Ma, KS_Ten, KS_Email, KS_SDT, KS_TS_Tang, KS_TS_Phong, KS_DanhGia, KS_TheoDoi, DC_Ma
    `;
    const values = [data.KS_Ten, data.KS_Email, data.KS_SDT, data.KS_HashPass || null, id];
    const result = await db.query(query, values);
    return result.rows[0];
  },

  updateAddressId: async (ks_ma, dc_ma) => {
    const query = 'UPDATE KhachSan SET DC_Ma = $1 WHERE KS_Ma = $2 RETURNING *';
    const result = await db.query(query, [dc_ma, ks_ma]);
    return result.rows[0];
  },

  getProfileWithAddress: async (id) => {
    const query = `
      SELECT k.*, d.dc_mota, d.dc_gps, x.xa_ten, t.th_ten
      FROM KhachSan k
      LEFT JOIN DIA_CHI d ON k.dc_ma = d.dc_ma
      LEFT JOIN XA x ON d.xa_ma = x.xa_ma
      LEFT JOIN TINH t ON x.th_ma = t.th_ma
      WHERE k.ks_ma = $1
    `;
    const result = await db.query(query, [id]);
    return result.rows[0];
  },
  getAllForAdmin: async () => {
    const query = `
      SELECT 
        k.ks_ma, k.ks_ten, k.ks_email, k.ks_sdt, 
        k.ks_ts_tang, k.ks_ts_phong, k.ks_danhgia, k.ks_theodoi,
        d.dc_mota, d.dc_gps, x.xa_ten, t.th_ten
      FROM KhachSan k
      LEFT JOIN DIA_CHI d ON k.dc_ma = d.dc_ma
      LEFT JOIN XA x ON d.xa_ma = x.xa_ma
      LEFT JOIN TINH t ON x.th_ma = t.th_ma
      ORDER BY k.ks_ten ASC
    `;
    const result = await db.query(query);
    return result.rows;
  }
};

module.exports = KhachSanModel;