const pool = require('../../config/db');

const TienNghiModel = {
  getAll: async () => {
    const result = await pool.query('SELECT * FROM TIEN_NGHI ORDER BY tn_ma ASC');
    return result.rows;
  },

  // ✅ FIX #7: Thêm method này để sinh mã tự động (thay vì Math.random)
  getLatestMa: async () => {
    const result = await pool.query(`
      SELECT tn_ma FROM TIEN_NGHI
      WHERE tn_ma LIKE 'TN%' AND tn_ma ~ '[0-9]'
      ORDER BY CAST(REGEXP_REPLACE(tn_ma, '\\D', '', 'g') AS INTEGER) DESC
      LIMIT 1
    `);
    return result.rows[0]?.tn_ma || null;
  },

  create: async (data) => {
    const { TN_MA, TN_Ten, TN_MoTa, TN_DanhGia } = data;
    const query = `
      INSERT INTO TIEN_NGHI (tn_ma, tn_ten, tn_mota, tn_danhgia)
      VALUES ($1, $2, $3, $4) RETURNING *;
    `;
    const result = await pool.query(query, [TN_MA, TN_Ten, TN_MoTa || null, TN_DanhGia || null]);
    return result.rows[0];
  },

  update: async (id, data) => {
    const { TN_Ten, TN_MoTa, TN_DanhGia } = data;
    const query = `
      UPDATE TIEN_NGHI SET tn_ten = $1, tn_mota = $2, tn_danhgia = $3
      WHERE tn_ma = $4 RETURNING *;
    `;
    const result = await pool.query(query, [TN_Ten, TN_MoTa || null, TN_DanhGia || null, id]);
    return result.rows[0];
  },

  delete: async (id) => {
    const result = await pool.query('DELETE FROM TIEN_NGHI WHERE tn_ma = $1 RETURNING *', [id]);
    return result.rows[0];
  },
};

module.exports = TienNghiModel;