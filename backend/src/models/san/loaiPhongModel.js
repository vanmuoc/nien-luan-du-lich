const pool = require('../../config/db');

const LoaiPhongModel = {
  getAll: async () => {
    const result = await pool.query('SELECT * FROM LOAIPHONG ORDER BY LP_Ma ASC');
    return result.rows;
  },

  create: async (data) => {
    const { LP_Ma, lp_ten, lp_mota } = data;
    const query = `
      INSERT INTO LOAIPHONG (LP_Ma, lp_ten, lp_mota)
      VALUES ($1, $2, $3) RETURNING *;
    `;
    const result = await pool.query(query, [LP_Ma, lp_ten, lp_mota]);
    return result.rows[0];
  },

  update: async (id, data) => {
    const { lp_ten, lp_mota} = data;
    const query = `
      UPDATE LOAIPHONG SET lp_ten = $1, lp_mota = $2
      WHERE LP_Ma = $3 RETURNING *;
    `;
    const result = await pool.query(query, [lp_ten, lp_mota, id]);
    return result.rows[0];
  },

  delete: async (id) => {
    const result = await pool.query('DELETE FROM LOAIPHONG WHERE LP_Ma = $1 RETURNING *', [id]);
    return result.rows[0];
  }
};

module.exports = LoaiPhongModel;