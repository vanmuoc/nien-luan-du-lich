// backend/src/models/khachsan/danhMucPhongModel.js
const pool = require('../../config/db');

const DanhMucPhongModel = {
  // Lấy tất cả danh mục phòng của 1 khách sạn
  getByKsMa: async (ksMa) => {
    const result = await pool.query(
      'SELECT * FROM danhmucphong WHERE ks_ma = $1 ORDER BY dmp_ma ASC',
      [ksMa]
    );
    return result.rows;
  },

  // Lấy 1 danh mục theo mã
  getById: async (id) => {
    const result = await pool.query(
      'SELECT * FROM danhmucphong WHERE dmp_ma = $1',
      [id]
    );
    return result.rows[0];
  },

  // Lấy mã lớn nhất để sinh mã tiếp theo (dùng LIKE 'DMP%' để tránh lẫn mã khác)
  getLatestMa: async () => {
    const result = await pool.query(
      "SELECT dmp_ma FROM danhmucphong WHERE dmp_ma LIKE 'DMP%' ORDER BY dmp_ma DESC LIMIT 1"
    );
    return result.rows[0]?.dmp_ma || null;
  },

  // Tạo mới — không đụng tới dmp_danhgia (để NULL, sau này tự tính)
  create: async (data) => {
    const { dmp_ma, dmp_ten, dmp_mota, dmp_icon, ks_ma } = data;
    const query = `
      INSERT INTO danhmucphong (dmp_ma, dmp_ten, dmp_mota, dmp_icon, ks_ma)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *;
    `;
    const result = await pool.query(query, [dmp_ma, dmp_ten, dmp_mota, dmp_icon, ks_ma]);
    return result.rows[0];
  },

  // Cập nhật — CHỈ động vào ten/mota/icon, KHÔNG đụng dmp_danhgia
  update: async (id, data) => {
    const { dmp_ten, dmp_mota, dmp_icon } = data;
    const query = `
      UPDATE danhmucphong
      SET dmp_ten = $1,
          dmp_mota = $2,
          dmp_icon = $3
      WHERE dmp_ma = $4
      RETURNING *;
    `;
    const result = await pool.query(query, [dmp_ten, dmp_mota, dmp_icon, id]);
    return result.rows[0];
  },

  // Xóa
  delete: async (id) => {
    const result = await pool.query(
      'DELETE FROM danhmucphong WHERE dmp_ma = $1 RETURNING *',
      [id]
    );
    return result.rows[0];
  },
};

module.exports = DanhMucPhongModel;