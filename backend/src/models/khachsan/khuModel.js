const pool = require('../../config/db');

const KhuModel = {
  getByKsMa: async (ksMa) => {
    // Thêm subquery đếm số tầng
    const query = `
      SELECT k.*, 
             (SELECT COUNT(*) FROM tang t WHERE t.khu_ma = k.khu_ma) AS so_tang
      FROM khu k 
      WHERE k.ks_ma = $1 
      ORDER BY k.khu_ma ASC
    `;
    const result = await pool.query(query, [ksMa]);
    return result.rows;
  },
  getById: async (id) => {
    const result = await pool.query('SELECT * FROM khu WHERE khu_ma = $1', [id]);
    return result.rows[0];
  },
  getLatestMa: async () => {
    const result = await pool.query(
      "SELECT khu_ma FROM khu WHERE khu_ma LIKE 'KHU%' ORDER BY khu_ma DESC LIMIT 1"
    );
    return result.rows[0]?.khu_ma || null;
  },
  create: async (data) => {
    const { khu_ma, khu_ten, khu_mota, ks_ma } = data;
    const query = `INSERT INTO khu (khu_ma, khu_ten, khu_mota, ks_ma) VALUES ($1, $2, $3, $4) RETURNING *;`;
    const result = await pool.query(query, [khu_ma, khu_ten, khu_mota, ks_ma]);
    return result.rows[0];
  },
  update: async (id, data) => {
    const { khu_ten, khu_mota } = data;
    const query = `UPDATE khu SET khu_ten = $1, khu_mota = $2 WHERE khu_ma = $3 RETURNING *;`;
    const result = await pool.query(query, [khu_ten, khu_mota, id]);
    return result.rows[0];
  },
  delete: async (id) => {
    const result = await pool.query('DELETE FROM khu WHERE khu_ma = $1 RETURNING *', [id]);
    return result.rows[0];
  },
};

module.exports = KhuModel;