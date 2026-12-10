const pool = require('../../config/db');

const PhiChiecKhauModel = {
  getTreeWithLatestFee: async (stmdtl_ma) => {
    try {
      const query = `
        WITH RECURSIVE CategoryTree AS (
            SELECT ndv_ma, ndv_ten, ndv_cha, 1 as level, ndv_ma::text as path
            FROM NganhDichVu
            WHERE ndv_cha IS NULL
            UNION ALL
            SELECT c.ndv_ma, c.ndv_ten, c.ndv_cha, ct.level + 1, ct.path || ' > ' || c.ndv_ma
            FROM NganhDichVu c
            JOIN CategoryTree ct ON c.ndv_cha = ct.ndv_ma
            WHERE ct.level < 5
        ),
        LatestFee AS (
            SELECT DISTINCT ON (ndv_ma) ndv_ma, pcks_phantram
            FROM PhiChiecKhauSan
            WHERE stmdtl_ma = $1
            ORDER BY ndv_ma, pcks_thoidiem DESC
        )
        SELECT
            ct.ndv_ma AS "NDV_Ma",
            ct.ndv_ten AS "NDV_Ten",
            ct.ndv_cha AS "NDV_Cha",
            ct.level AS "level",
            lf.pcks_phantram AS "PCKS_PhanTram"
        FROM CategoryTree ct
        LEFT JOIN LatestFee lf ON ct.ndv_ma = lf.ndv_ma
        ORDER BY ct.path;
      `;
      const result = await pool.query(query, [stmdtl_ma]);
      return result.rows;
    } catch (error) {
      console.error('LỖI SQL GET TABLE:', error.message);
      throw error;
    }
  },

  updateFee: async (data) => {
    const { NDV_Ma, STMDTL_Ma, PCKS_PhanTram } = data;
    const query = `
      INSERT INTO PhiChiecKhauSan (pcks_thoidiem, pcks_phantram, ndv_ma, stmdtl_ma)
      VALUES (CURRENT_TIMESTAMP, $1, $2, $3) RETURNING *;
    `;
    const result = await pool.query(query, [PCKS_PhanTram, NDV_Ma, STMDTL_Ma]);
    return result.rows[0];
  },
};

// ✅ FIX #13: Wrapper transaction cho xóa (cần tách vì model này export trực tiếp)
const deleteCategoryTransaction = async (id) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM PhiChiecKhauSan WHERE ndv_ma = $1', [id]);
    const result = await client.query(
      'DELETE FROM NganhDichVu WHERE ndv_ma = $1 RETURNING *',
      [id]
    );
    await client.query('COMMIT');
    return result.rows[0];
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
};

module.exports = { ...PhiChiecKhauModel, deleteTransaction: deleteCategoryTransaction };