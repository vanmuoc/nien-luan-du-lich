const pool = require('../../config/db');

const DuyetPhongModel = {
  getAllForAdmin: async () => {
    const query = `
      SELECT 
        p.phong_ma, p.phong_ten, p.phong_succhua, p.tang_stt, k.khu_ma, p.nhom_phong_ma, p.is_dai_dien,
        ks.ks_ten AS ten_khach_san, ks.ks_ma,
        ndv.ndv_ten, dmp.dmp_ten, lp.lp_ten, -- ✅ Lấy thêm tên ngành, danh mục, loại phòng
        tt.ttdp_ma, tt.ttdp_ten, tt.thoigian, tt.yeu_cau_ks, tt.phan_hoi_san
      FROM phong p
      JOIN tang t ON p.tang_stt = t.tang_stt
      JOIN khu k ON t.khu_ma = k.khu_ma
      JOIN khachsan ks ON k.ks_ma = ks.ks_ma
      LEFT JOIN NganhDichVu ndv ON p.ndv_ma = ndv.ndv_ma
      LEFT JOIN DanhMucPhong dmp ON p.dmp_ma = dmp.dmp_ma
      LEFT JOIN LoaiPhong lp ON p.lp_ma = lp.lp_ma
      JOIN LATERAL (
          SELECT c.ttdp_ma, t2.ttdp_ten, c.thoigian, c.yeu_cau_ks, c.phan_hoi_san
          FROM chi_tiet_tt_duyet_phong c
          JOIN trang_thai_duyet_phong t2 ON c.ttdp_ma = t2.ttdp_ma
          WHERE c.phong_ma = p.phong_ma
          ORDER BY c.thoigian DESC, c.id DESC
          LIMIT 1
      ) tt ON true
      WHERE tt.ttdp_ma != 'TTDP01' 
        AND (p.is_dai_dien = true OR p.nhom_phong_ma IS NULL)
      ORDER BY tt.thoigian DESC
    `;
    const result = await pool.query(query);
    return result.rows;
  },

  insertTrangThai: async (data) => {
    const { phong_ma, ttdp_ma, phan_hoi_san } = data;
    const query = `
      INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, phan_hoi_san)
      VALUES ($1, $2, $3) RETURNING *;
    `;
    const result = await pool.query(query, [phong_ma, ttdp_ma, phan_hoi_san]);
    return result.rows[0];
  }
};

module.exports = DuyetPhongModel;