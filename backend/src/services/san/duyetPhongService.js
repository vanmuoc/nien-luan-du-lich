const DuyetPhongModel = require('../../models/san/duyetPhongModel');
const pool = require('../../config/db');

const DuyetPhongService = {
  getAll: async () => {
    return await DuyetPhongModel.getAllForAdmin();
  },

  updateStatus: async (id, data) => {
    const { ttdp_ma, phan_hoi_san } = data;
    if (!['TTDP03', 'TTDP04'].includes(ttdp_ma)) {
      throw new Error('Hành động không hợp lệ.');
    }

    // 1. Kiểm tra trạng thái hiện tại của phòng đang được duyệt
    const current = await pool.query(
      `SELECT ttdp_ma FROM chi_tiet_tt_duyet_phong WHERE phong_ma = $1 ORDER BY thoigian DESC LIMIT 1`, [id]
    );
    if (current.rows[0]?.ttdp_ma === 'TTDP01') {
      throw new Error('Phòng này chưa được khách sạn gửi duyệt.');
    }

    // 2. Cập nhật trạng thái cho phòng hiện tại
    await DuyetPhongModel.insertTrangThai({ phong_ma: id, ttdp_ma, phan_hoi_san });

    // 3. ✅ LOGIC CASCADE: Kiểm tra xem phòng này có phải Đại diện không?
    const phongRes = await pool.query(
      'SELECT is_dai_dien, nhom_phong_ma FROM phong WHERE phong_ma = $1',
      [id]
    );
    const phong = phongRes.rows[0];

    // Nếu là Đại diện, tự động duyệt toàn bộ phòng con
    if (phong && phong.is_dai_dien && phong.nhom_phong_ma) {
      const childrenRes = await pool.query(
        'SELECT phong_ma FROM phong WHERE nhom_phong_ma = $1 AND is_dai_dien = false',
        [phong.nhom_phong_ma]
      );
      
      const children = childrenRes.rows;
      
      // Duyệt từng phòng con (dùng Promise.all để chạy song song cho nhanh)
      const promises = children.map(child => 
        DuyetPhongModel.insertTrangThai({ 
          phong_ma: child.phong_ma, 
          ttdp_ma, 
          phan_hoi_san: phan_hoi_san 
            ? `[Tự động từ Đại diện] ${phan_hoi_san}` 
            : '[Tự động từ Đại diện]' 
        })
      );
      await Promise.all(promises);
    }

    return { message: 'Đã cập nhật trạng thái phòng.' };
  }
};

module.exports = DuyetPhongService;