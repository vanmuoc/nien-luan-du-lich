// backend/src/models/khachsan/danhMucDichVuKSModel.js
const pool = require('../../config/db');

const DanhMucDichVuKSModel = {
  // Lấy tất cả danh mục dịch vụ của 1 khách sạn
  getByKsMa: async (ksMa) => {
    const result = await pool.query(
      'SELECT * FROM danhmucdichvuks WHERE ks_ma = $1 ORDER BY dmdvks_ma ASC',
      [ksMa]
    );
    return result.rows;
  },

  // Lấy 1 danh mục theo mã
  getById: async (id) => {
    const result = await pool.query(
      'SELECT * FROM danhmucdichvuks WHERE dmdvks_ma = $1',
      [id]
    );
    return result.rows[0];
  },

  // Lấy mã lớn nhất để sinh mã tiếp theo (dùng LIKE 'DVKS%')
  getLatestMa: async () => {
    const result = await pool.query(
      "SELECT dmdvks_ma FROM danhmucdichvuks WHERE dmdvks_ma LIKE 'DVKS%' ORDER BY dmdvks_ma DESC LIMIT 1"
    );
    return result.rows[0]?.dmdvks_ma || null;
  },

  // Tạo mới — không đụng tới dmdvks_danhgia
  create: async (data) => {
    const { dmdvks_ma, dmdvks_ten, dmdvks_mota, dmdvks_icon, ks_ma } = data;
    const query = `
      INSERT INTO danhmucdichvuks (dmdvks_ma, dmdvks_ten, dmdvks_mota, dmdvks_icon, ks_ma)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *;
    `;
    const result = await pool.query(query, [dmdvks_ma, dmdvks_ten, dmdvks_mota, dmdvks_icon, ks_ma]);
    return result.rows[0];
  },

  // Cập nhật — CHỈ động vào ten/mota/icon, KHÔNG đụng dmdvks_danhgia
  update: async (id, data) => {
    const { dmdvks_ten, dmdvks_mota, dmdvks_icon } = data;
    const query = `
      UPDATE danhmucdichvuks
      SET dmdvks_ten = $1,
          dmdvks_mota = $2,
          dmdvks_icon = $3
      WHERE dmdvks_ma = $4
      RETURNING *;
    `;
    const result = await pool.query(query, [dmdvks_ten, dmdvks_mota, dmdvks_icon, id]);
    return result.rows[0];
  },

  // Xóa
  delete: async (id) => {
    const result = await pool.query(
      'DELETE FROM danhmucdichvuks WHERE dmdvks_ma = $1 RETURNING *',
      [id]
    );
    return result.rows[0];
  },
};

module.exports = DanhMucDichVuKSModel;