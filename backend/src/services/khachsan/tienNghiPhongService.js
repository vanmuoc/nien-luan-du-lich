const crypto = require('crypto');
const TienNghiPhongModel = require('../../models/khachsan/tienNghiPhongModel');
const pool = require('../../config/db');

// Hàm phụ trợ lấy danh sách phòng (bao gồm cả phòng con nếu là đại diện)
const getTargetRooms = async (client, phongMa) => {
  const pRes = await client.query('SELECT is_dai_dien, nhom_phong_ma FROM phong WHERE phong_ma = $1', [phongMa]);
  const phong = pRes.rows[0];
  let targetMas = [phongMa];
  if (phong?.is_dai_dien && phong?.nhom_phong_ma) {
    const children = await client.query('SELECT phong_ma FROM phong WHERE nhom_phong_ma = $1', [phong.nhom_phong_ma]);
    targetMas = children.rows.map(r => r.phong_ma);
  }
  return targetMas;
};
const TienNghiPhongService = {
  getAllByPhong: async (phongMa) => {
    if (!phongMa) throw new Error('Thiếu mã phòng.');
    return await TienNghiPhongModel.getByPhong(phongMa);
  },

  addImage: async (data) => {
    if (!data.tn_ma || !data.phong_ma) throw new Error('Thiếu thông tin bắt buộc.');

    const pha_ma = 'PHA' + crypto.randomBytes(4).toString('hex').slice(0, 7).toUpperCase();

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // 1. Thêm ảnh trực tiếp bằng client (không dùng Model để giữ transaction)
      const queryInsert = `
        INSERT INTO tiennghi_phong (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu)
        VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *;
      `;
      const result = await client.query(queryInsert, [
        data.tn_ma, data.phong_ma, pha_ma, data.pha_link, data.pha_anhchinh, data.pha_mota, data.pha_sothutu || 1
      ]);

      // 2. Cập nhật trạng thái sang Chờ duyệt (TTDP02)
      const pRes = await client.query('SELECT is_dai_dien, nhom_phong_ma FROM phong WHERE phong_ma = $1', [data.phong_ma]);
      const phong = pRes.rows[0];

      let targetMas = [data.phong_ma];
      if (phong?.is_dai_dien && phong?.nhom_phong_ma) {
        const children = await client.query('SELECT phong_ma FROM phong WHERE nhom_phong_ma = $1', [phong.nhom_phong_ma]);
        targetMas = children.rows.map(r => r.phong_ma);
      }

      for (const phongMa of targetMas) {
        const currentStatus = await client.query(
          `SELECT ttdp_ma FROM chi_tiet_tt_duyet_phong WHERE phong_ma = $1 ORDER BY thoigian DESC, id DESC LIMIT 1`,
          [phongMa]
        );
        
        if (currentStatus.rows[0]?.ttdp_ma !== 'TTDP02') {
          await client.query(
            `INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, yeu_cau_ks) 
             VALUES ($1, 'TTDP02', 'Tự động chuyển sang chờ duyệt do có cập nhật tiện nghi.')`,
            [phongMa]
          );
        }
      }

      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  removeTienNghi: async (phongMa, tnMa) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      await client.query(`DELETE FROM tiennghi_phong WHERE phong_ma = $1 AND tn_ma = $2`, [phongMa, tnMa]);

      const pRes = await client.query('SELECT is_dai_dien, nhom_phong_ma FROM phong WHERE phong_ma = $1', [phongMa]);
      const phong = pRes.rows[0];

      let targetMas = [phongMa];
      if (phong?.is_dai_dien && phong?.nhom_phong_ma) {
        const children = await client.query('SELECT phong_ma FROM phong WHERE nhom_phong_ma = $1', [phong.nhom_phong_ma]);
        targetMas = children.rows.map(r => r.phong_ma);
      }

      for (const id of targetMas) {
        const currentStatus = await client.query(
          `SELECT ttdp_ma FROM chi_tiet_tt_duyet_phong WHERE phong_ma = $1 ORDER BY thoigian DESC, id DESC LIMIT 1`,
          [id]
        );
        
        if (currentStatus.rows[0]?.ttdp_ma !== 'TTDP02') {
          await client.query(
            `INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, yeu_cau_ks) 
             VALUES ($1, 'TTDP02', 'Tự động chuyển sang chờ duyệt do có xóa tiện nghi.')`,
            [id]
          );
        }
      }

      await client.query('COMMIT');
      return { message: 'Đã gỡ tiện nghi và chuyển phòng sang chờ duyệt.' };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },
  updateAmenityOrder: async (phongMa, items) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const targetMas = await getTargetRooms(client, phongMa);

      for (const item of items) {
        await client.query(
          `UPDATE tiennghi_phong SET tn_sothutu = $1 WHERE phong_ma = ANY($2) AND tn_ma = $3`,
          [item.tn_sothutu, targetMas, item.tn_ma]
        );
      }
      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  // ✅ THÊM HÀM: Cập nhật thứ tự Hình ảnh
  updateImageOrder: async (phongMa, tnMa, items) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const targetMas = await getTargetRooms(client, phongMa);

      for (const item of items) {
        // Dùng pha_link để update vì phòng con có pha_ma khác nhau nhưng link ảnh giống nhau
        await client.query(
          `UPDATE tiennghi_phong 
           SET pha_sothutu = $1, pha_anhchinh = $2 
           WHERE phong_ma = ANY($3) AND tn_ma = $4 AND pha_link = $5`,
          [item.pha_sothutu, item.pha_anhchinh, targetMas, tnMa, item.pha_link]
        );
      }
      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
};

module.exports = TienNghiPhongService;