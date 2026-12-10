const pool = require('../../config/db');

const KhungGioModel = {
  getAllByKs: async (ksMa) => {
    const result = await pool.query(
      'SELECT * FROM phong_khung_gio WHERE ks_ma = $1 ORDER BY kg_checkin ASC',
      [ksMa]
    );
    return result.rows;
  },
  getLatestMa: async () => {
    const result = await pool.query(
      "SELECT kg_ma FROM phong_khung_gio WHERE kg_ma LIKE 'KG%' ORDER BY kg_ma DESC LIMIT 1"
    );
    return result.rows[0]?.kg_ma || null;
  },
  create: async (data) => {
    const { kg_ma, kg_ten, kg_checkin, kg_checkout, ks_ma } = data;
    const query = `
      INSERT INTO phong_khung_gio (kg_ma, kg_ten, kg_checkin, kg_checkout, ks_ma)
      VALUES ($1, $2, $3, $4, $5) RETURNING *;
    `;
    const result = await pool.query(query, [kg_ma, kg_ten, kg_checkin, kg_checkout, ks_ma]);
    return result.rows[0];
  },
  update: async (id, data) => {
    const { kg_ten, kg_checkin, kg_checkout } = data;
    const query = `
      UPDATE phong_khung_gio 
      SET kg_ten = $1, kg_checkin = $2, kg_checkout = $3 
      WHERE kg_ma = $4 RETURNING *;
    `;
    const result = await pool.query(query, [kg_ten, kg_checkin, kg_checkout, id]);
    return result.rows[0];
  },
  delete: async (id) => {
    const result = await pool.query('DELETE FROM phong_khung_gio WHERE kg_ma = $1 RETURNING *', [id]);
    return result.rows[0];
  }
};

module.exports = KhungGioModel;