const pool = require('../../config/db');

const PhongModel = {
  getByTang: async (tangStt) => {
    const query = `
      SELECT p.*, tt.ttdp_ma, tt.ttdp_ten, tt.thoigian, tt.yeu_cau_ks, tt.phan_hoi_san
      FROM phong p
      LEFT JOIN LATERAL (
          SELECT c.ttdp_ma, t.ttdp_ten, c.thoigian, c.yeu_cau_ks, c.phan_hoi_san
          FROM chi_tiet_tt_duyet_phong c
          JOIN trang_thai_duyet_phong t ON c.ttdp_ma = t.ttdp_ma
          WHERE c.phong_ma = p.phong_ma
        ORDER BY c.thoigian DESC, c.id DESC -- ✅ THÊM ID DESC
          LIMIT 1
      ) tt ON true
      WHERE p.tang_stt = $1 
      ORDER BY p.phong_ten ASC
    `;
    const result = await pool.query(query, [tangStt]);
    return result.rows;
  },

  getAllRooms: async (ksMa) => {
    // ĐÃ XÓA JOIN VỚI BẢNG danh_muc_phong ĐỂ TRÁNH LỖI
    const query = `
      SELECT p.*, 
             t.tang_ten, 
             k.khu_ten, 
             k.khu_ma, 
             tt.ttdp_ma, 
             ts.ttdp_ten
      FROM phong p
      JOIN tang t ON p.tang_stt = t.tang_stt
      JOIN khu k ON t.khu_ma = k.khu_ma
      LEFT JOIN LATERAL (
          SELECT c.ttdp_ma
          FROM chi_tiet_tt_duyet_phong c
          WHERE c.phong_ma = p.phong_ma
        ORDER BY c.thoigian DESC, c.id DESC -- ✅ THÊM ID DESC
          LIMIT 1
      ) tt ON true
      LEFT JOIN trang_thai_duyet_phong ts ON tt.ttdp_ma = ts.ttdp_ma
      WHERE k.ks_ma = $1
      ORDER BY p.phong_ten ASC
    `;
    try {
      const result = await pool.query(query, [ksMa]);
      return result.rows;
    } catch (error) {
      console.error("=== LỖI SQL getAllRooms ===");
      console.error(error.message);
      console.error("===========================");
      throw error;
    }
  },

  getById: async (id) => {
    const result = await pool.query('SELECT * FROM phong WHERE phong_ma = $1', [id]);
    return result.rows[0];
  },

  getLatestMa: async () => {
    const result = await pool.query(
      "SELECT phong_ma FROM phong WHERE phong_ma LIKE 'P%' ORDER BY phong_ma DESC LIMIT 1"
    );
    return result.rows[0]?.phong_ma || null;
  },

  create: async (data) => {
    const { phong_ma, phong_ten, phong_succhua, tang_stt, dmp_ma, lp_ma, ndv_ma, is_dai_dien, nhom_phong_ma } = data;
    const query = `
      INSERT INTO phong (phong_ma, phong_ten, phong_succhua, tang_stt, dmp_ma, lp_ma, ndv_ma, is_dai_dien, nhom_phong_ma)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *;
    `;
    const result = await pool.query(query, [phong_ma, phong_ten, phong_succhua, tang_stt, dmp_ma, lp_ma, ndv_ma, is_dai_dien, nhom_phong_ma]);
    return result.rows[0];
  },

  update: async (id, data) => {
    const { phong_ten, phong_succhua, dmp_ma, lp_ma } = data;
    const query = `
      UPDATE phong 
      SET phong_ten = $1, phong_succhua = $2, dmp_ma = $3, lp_ma = $4
      WHERE phong_ma = $5 RETURNING *;
    `;
    const result = await pool.query(query, [phong_ten, phong_succhua, dmp_ma, lp_ma, id]);
    return result.rows[0];
  },

  delete: async (id) => {
    const result = await pool.query('DELETE FROM phong WHERE phong_ma = $1 RETURNING *', [id]);
    return result.rows[0];
  },

  insertTrangThai: async (data) => {
    const { phong_ma, ttdp_ma, yeu_cau_ks = null, phan_hoi_san = null } = data;
    const query = `
      INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, yeu_cau_ks, phan_hoi_san)
      VALUES ($1, $2, $3, $4) RETURNING *;
    `;
    const result = await pool.query(query, [phong_ma, ttdp_ma, yeu_cau_ks, phan_hoi_san]);
    return result.rows[0];
  },
  getByKhachSan: async (ksMa) => {
    const query = `
      SELECT p.*, t.tang_ten, k.khu_ten, 
             tt.ttdp_ma, ts.ttdp_ten
      FROM phong p
      JOIN tang t ON p.tang_stt = t.tang_stt
      JOIN khu k ON t.khu_ma = k.khu_ma
      LEFT JOIN LATERAL (
          SELECT c.ttdp_ma
          FROM chi_tiet_tt_duyet_phong c
          WHERE c.phong_ma = p.phong_ma
          ORDER BY c.thoigian DESC, c.id DESC
          LIMIT 1
      ) tt ON true
      LEFT JOIN trang_thai_duyet_phong ts ON tt.ttdp_ma = ts.ttdp_ma
      WHERE k.ks_ma = $1
      ORDER BY k.khu_ten ASC, t.tang_ten ASC, p.phong_ten ASC
    `;
    const result = await pool.query(query, [ksMa]);
    return result.rows;
  },
};

module.exports = PhongModel;