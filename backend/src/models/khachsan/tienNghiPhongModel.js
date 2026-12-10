const pool = require('../../config/db');

const TienNghiPhongModel = {
  // Lấy tất cả tiện nghi của một phòng (kèm theo tên tiện nghi gốc)
  getByPhong: async (phongMa) => {
    const query = `
      SELECT 
        tp.tn_ma, tn.tn_ten, 
        tp.pha_ma, tp.pha_link, tp.pha_anhchinh, tp.pha_mota, tp.pha_sothutu,
        tp.tn_sothutu
      FROM tiennghi_phong tp
      JOIN tien_nghi tn ON tp.tn_ma = tn.tn_ma
      WHERE tp.phong_ma = $1
      ORDER BY tp.tn_sothutu ASC, tn.tn_ten ASC, tp.pha_sothutu ASC, tp.pha_ma ASC
    `;
    const result = await pool.query(query, [phongMa]);
    return result.rows;
  },

  // Thêm 1 ảnh/chi tiết cho tiện nghi của phòng
  addImage: async (data) => {
    const { tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu } = data;
    const query = `
      INSERT INTO tiennghi_phong (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu)
      VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *;
    `;
    const result = await pool.query(query, [tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu]);
    return result.rows[0];
  },

  // Xóa 1 ảnh/chi tiết tiện nghi (hoặc xóa cả cụm nếu muốn)
  deleteImage: async (phong_ma, tn_ma, pha_ma) => {
    const query = `DELETE FROM tiennghi_phong WHERE phong_ma = $1 AND tn_ma = $2 AND pha_ma = $3 RETURNING *`;
    const result = await pool.query(query, [phong_ma, tn_ma, pha_ma]);
    return result.rows[0];
  },

  // Xóa toàn bộ tiện nghi của 1 phòng (nếu user muốn gỡ bỏ tiện nghi đó khỏi phòng)
  deleteTienNghiByPhong: async (phong_ma, tn_ma) => {
    const query = `DELETE FROM tiennghi_phong WHERE phong_ma = $1 AND tn_ma = $2 RETURNING *`;
    const result = await pool.query(query, [phong_ma, tn_ma]);
    return result.rows;
  }
};

module.exports = TienNghiPhongModel;