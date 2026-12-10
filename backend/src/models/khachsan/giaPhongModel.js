const db = require('../../config/db');

const GiaPhongModel = {
  getGiaMacDinhHienTai: async (phongMa, ngayXem = null) => {
    const ngayHieuLuc = ngayXem || new Date().toISOString().split('T')[0];

    const phongRes = await db.query(
      'SELECT is_dai_dien, nhom_phong_ma FROM phong WHERE phong_ma = $1',
      [phongMa]
    );
    const phong = phongRes.rows[0];

    let soLuongMacDinh = 1;
    if (phong && phong.is_dai_dien && phong.nhom_phong_ma) {
      const countRes = await db.query(
        'SELECT COUNT(*) as total FROM phong WHERE nhom_phong_ma = $1 AND is_dai_dien = false',
        [phong.nhom_phong_ma]
      );
      soLuongMacDinh = parseInt(countRes.rows[0].total) || 1;
    }

    // ✅ FIX: Thêm điều kiện (gp_ngaybatdau IS NULL) để đọc được cả data cũ
    const query = `
      SELECT kg_ma, gp_giathue, so_luong, gp_ngaybatdau
      FROM gia_phong
      WHERE phong_ma = $1
        AND gp_ten_dot = 'MẶC ĐỊNH'
        AND (gp_ngaybatdau <= $2 OR gp_ngaybatdau IS NULL)
        AND (gp_ngayketthuc IS NULL OR gp_ngayketthuc >= $2)
    `;
    const result = await db.query(query, [phongMa, ngayHieuLuc]);

    return result.rows.map((r) => ({
      ...r,
      so_luong: phong && phong.is_dai_dien ? soLuongMacDinh : 1,
    }));
  },

  getLichSuGia: async (phongMa) => {
    const query = `
      SELECT gp_id, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc
      FROM gia_phong
      WHERE phong_ma = $1
      ORDER BY gp_ngaybatdau DESC, gp_id DESC
    `;
    const result = await db.query(query, [phongMa]);
    return result.rows;
  },

  checkOverlapDotGiaTx: async (client, phongMa, ngayBatDau, ngayKetThuc) => {
    const result = await client.query(
      `SELECT gp_id FROM gia_phong
       WHERE phong_ma = $1 AND gp_ten_dot != 'MẶC ĐỊNH'
         AND gp_ngaybatdau <= $3 AND gp_ngayketthuc >= $2
       LIMIT 1`,
      [phongMa, ngayBatDau, ngayKetThuc]
    );
    return result.rows.length > 0;
  },

  checkTrungTenDot: async (client, phongMa, tenDot) => {
    const result = await client.query(
      `SELECT 1 FROM gia_phong WHERE phong_ma = $1 AND gp_ten_dot = $2 LIMIT 1`,
      [phongMa, tenDot]
    );
    return result.rows.length > 0;
  },

  saveGiaMacDinh: async (phongMa, dataArray, ngayBatDau) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const phongRes = await client.query(
        'SELECT is_dai_dien, nhom_phong_ma FROM phong WHERE phong_ma = $1',
        [phongMa]
      );
      const phong = phongRes.rows[0];
      if (!phong) throw new Error('Không tìm thấy phòng.');

      let danhSachPhongMa = [phongMa];
      let soLuongMacDinh = 1;

      if (phong.is_dai_dien && phong.nhom_phong_ma) {
        const childrenRes = await client.query(
          'SELECT phong_ma FROM phong WHERE nhom_phong_ma = $1',
          [phong.nhom_phong_ma]
        );
        danhSachPhongMa = childrenRes.rows.map((r) => r.phong_ma);
        soLuongMacDinh = Math.max(danhSachPhongMa.length - 1, 1);
      }

      const dateObj = new Date(ngayBatDau);
      dateObj.setDate(dateObj.getDate() - 1);
      const ngayKetThucCu = dateObj.toISOString().split('T')[0];

      for (const currentPhongMa of danhSachPhongMa) {
        const currentOpen = await client.query(
          `SELECT gp_ngaybatdau FROM gia_phong
           WHERE phong_ma = $1 AND gp_ten_dot = 'MẶC ĐỊNH' AND gp_ngayketthuc IS NULL
           LIMIT 1`,
          [currentPhongMa]
        );
        if (
          currentOpen.rows[0]?.gp_ngaybatdau &&
          new Date(currentOpen.rows[0].gp_ngaybatdau) >= new Date(ngayBatDau)
        ) {
          throw new Error(
            `Ngày áp dụng phải sau ngày bắt đầu của giá hiện tại (${currentOpen.rows[0].gp_ngaybatdau}).`
          );
        }

        await client.query(
          `UPDATE gia_phong SET gp_ngayketthuc = $1
           WHERE phong_ma = $2 AND gp_ten_dot = 'MẶC ĐỊNH' AND gp_ngayketthuc IS NULL`,
          [ngayKetThucCu, currentPhongMa]
        );

        const isCurrentDaiDien = currentPhongMa === phongMa;
        for (const item of dataArray) {
          const finalSoLuong = isCurrentDaiDien ? soLuongMacDinh : 1;
          
          // ✅ FIX: Thêm gp_thoidiem = CURRENT_DATE
          await client.query(
            `INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_thoidiem, gp_ngaybatdau, gp_ngayketthuc, so_luong)
             VALUES ($1, $2, $3, 'MẶC ĐỊNH', CURRENT_DATE, $4, NULL, $5)`,
            [currentPhongMa, item.kg_ma, item.gp_giathue, ngayBatDau, finalSoLuong]
          );
        }
      }

      await client.query('COMMIT');
      return true;
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  },

  saveDotGia: async (phongMa, data) => {
    const { ten_dot, ngay_bat_dau, ngay_ket_thuc, chi_tiet } = data;
    if (!chi_tiet || chi_tiet.length === 0) {
      throw new Error('Vui lòng nhập ít nhất 1 mức giá.');
    }
    if (new Date(ngay_ket_thuc) < new Date(ngay_bat_dau)) {
      throw new Error('Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.');
    }

    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const phongRes = await client.query(
        'SELECT is_dai_dien, nhom_phong_ma FROM phong WHERE phong_ma = $1',
        [phongMa]
      );
      const phong = phongRes.rows[0];
      if (!phong) throw new Error('Không tìm thấy phòng.');

      let danhSachPhongMa = [phongMa];
      if (phong.is_dai_dien && phong.nhom_phong_ma) {
        const childrenRes = await client.query(
          'SELECT phong_ma FROM phong WHERE nhom_phong_ma = $1',
          [phong.nhom_phong_ma]
        );
        danhSachPhongMa = childrenRes.rows.map((r) => r.phong_ma);
      }

      for (const pm of danhSachPhongMa) {
        const isOverlap = await GiaPhongModel.checkOverlapDotGiaTx(
          client, pm, ngay_bat_dau, ngay_ket_thuc
        );
        if (isOverlap) {
          throw new Error(`Phòng ${pm} đã có đợt giá trùng ngày. Vui lòng chọn ngày khác.`);
        }
      }

      const isTrungTen = await GiaPhongModel.checkTrungTenDot(client, phongMa, ten_dot);
      if (isTrungTen) {
        throw new Error(`Đã tồn tại đợt giá tên "${ten_dot}". Vui lòng chọn tên khác.`);
      }

      for (const pm of danhSachPhongMa) {
        for (const item of chi_tiet) {
          // ✅ FIX: Thêm gp_thoidiem = CURRENT_DATE
          await client.query(
            `INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_thoidiem, gp_ngaybatdau, gp_ngayketthuc)
             VALUES ($1, $2, $3, $4, CURRENT_DATE, $5, $6)`,
            [pm, item.kg_ma, item.gp_giathue, ten_dot, ngay_bat_dau, ngay_ket_thuc]
          );
        }
      }

      await client.query('COMMIT');
      return true;
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  },

  deleteDotGia: async (phongMa, tenDot) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const phongRes = await client.query(
        'SELECT is_dai_dien, nhom_phong_ma FROM phong WHERE phong_ma = $1',
        [phongMa]
      );
      const phong = phongRes.rows[0];
      if (!phong) throw new Error('Không tìm thấy phòng.');

      if (phong.is_dai_dien && phong.nhom_phong_ma) {
        const childrenRes = await client.query(
          'SELECT phong_ma FROM phong WHERE nhom_phong_ma = $1',
          [phong.nhom_phong_ma]
        );
        const danhSach = childrenRes.rows.map((r) => r.phong_ma);
        await client.query(
          `DELETE FROM gia_phong WHERE phong_ma = ANY($1) AND gp_ten_dot = $2`,
          [danhSach, tenDot]
        );
      } else {
        await client.query(
          `DELETE FROM gia_phong WHERE phong_ma = $1 AND gp_ten_dot = $2`,
          [phongMa, tenDot]
        );
      }

      await client.query('COMMIT');
      return true;
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  },
};

module.exports = GiaPhongModel;