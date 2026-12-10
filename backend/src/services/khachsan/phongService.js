const PhongModel = require('../../models/khachsan/phongModel');
const pool = require('../../config/db');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { AppError } = require('../../shared/errors/AppError');

const PhongService = {
  getAll: async (tangStt, ksMa) => {
    if (!tangStt) throw new Error('Thiếu mã Tầng.');
    // Chỉ cho xem tầng thuộc khách sạn đang đăng nhập (SEC-10)
    const owner = await pool.query(
      `SELECT k.ks_ma
         FROM tang t
         JOIN khu k ON t.khu_ma = k.khu_ma
        WHERE t.tang_stt = $1`,
      [tangStt]
    );
    if (!owner.rows.length || owner.rows[0].ks_ma !== ksMa) {
      throw new AppError('FORBIDDEN', 403, 'Bạn không có quyền xem dữ liệu này');
    }
    return await PhongModel.getByTang(tangStt);
  },

  getAllRooms: async (ksMa) => {
    if (!ksMa) throw new AppError('FORBIDDEN', 403, 'Bạn không có quyền xem dữ liệu này');
    return await PhongModel.getAllRooms(ksMa);
  },

  // ✅ HÀM HỖ TRỢ: Kiểm tra danh sách tên phòng có bị trùng trong KS không
  checkTrungTenPhong: async (client, tang_stt, dsTenPhong, excludePhongMa = null) => {
    if (!dsTenPhong || dsTenPhong.length === 0) return;

    // 1. Lấy mã khách sạn từ tầng
    const tangRes = await client.query('SELECT khu_ma FROM tang WHERE tang_stt = $1', [tang_stt]);
    if (tangRes.rows.length === 0) throw new Error('Tầng không hợp lệ.');
    const khu_ma = tangRes.rows[0].khu_ma;

    const khuRes = await client.query('SELECT ks_ma FROM khu WHERE khu_ma = $1', [khu_ma]);
    const ks_ma = khuRes.rows[0].ks_ma;

    // 2. Truy vấn tìm các phòng bị trùng tên trong cùng ks_ma
    let query = `
      SELECT p.phong_ten 
      FROM phong p
      JOIN tang t ON p.tang_stt = t.tang_stt
      JOIN khu k ON t.khu_ma = k.khu_ma
      WHERE k.ks_ma = $1 AND LOWER(p.phong_ten) = ANY($2)
    `;
    // Chuyển danh sách tên sang chữ thường để so sánh
    let params = [ks_ma, dsTenPhong.map(t => t.toLowerCase())];

    // Nếu là Update, bỏ qua tên của chính phòng đó
    if (excludePhongMa) {
      query += ` AND p.phong_ma != $3`;
      params.push(excludePhongMa);
    }

    const result = await client.query(query, params);
    
    if (result.rows.length > 0) {
      const trungTen = result.rows.map(r => r.phong_ten).join(', ');
      throw new Error(`Tên phòng [${trungTen}] đã tồn tại trong khách sạn này. Vui lòng chọn tên khác.`);
    }
  },

    create: async (data) => {
    const {
      mode, tu_phong, den_phong, phong_ten, phong_succhua,
      tang_stt, dmp_ma, lp_ma, ndv_ma, rates, dots, amenities,
      tien_to = "", hau_to = "" // ✅ Lấy thêm tiền tố và hậu tố (mặc định rỗng)
    } = data;

    // ✅ HÀM HỖ TRỢ TẠO TÊN PHÒNG
    const formatRoomName = (index) => {
      const prefix = (tien_to || "").trim();
      const suffix = (hau_to || "").trim();
      // Nếu không có tiền tố/hậu tố -> Mặc định "Phòng X"
      if (!prefix && !suffix) return `Phòng ${index}`;
      // Nếu có -> Ghép lại (VD: AA + 2 + _VIP = AA2_VIP)
      return `${prefix}${index}${suffix}`;
    };

    // ✅ BƯỚC CHUẨN BỊ: Lập danh sách các tên phòng sắp tạo để check trùng (Cách A)
    let dsTenPhongSeTao = [];
    if (mode === 'bulk') {
      for (let i = parseInt(tu_phong, 10); i <= parseInt(den_phong, 10); i++) {
        dsTenPhongSeTao.push(formatRoomName(i));
      }
    } else if (mode === 'single') {
      dsTenPhongSeTao.push(phong_ten);
    } else if (mode === 'representative') {
      dsTenPhongSeTao.push(phong_ten);
      for (let i = parseInt(tu_phong, 10); i <= parseInt(den_phong, 10); i++) {
        dsTenPhongSeTao.push(formatRoomName(i));
      }
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // ✅ KIỂM TRA TRÙNG TÊN TRƯỚC KHI TẠO
      await PhongService.checkTrungTenPhong(client, tang_stt, dsTenPhongSeTao);

      const createdRooms = [];
      let latest = await PhongModel.getLatestMa();
      let currentNum = latest ? parseInt(latest.substring(1), 10) : 0;

      const createSinglePhong = async (ten, isDaiDien, nhomPhongMa, totalRooms = 1) => {
        currentNum++;
        const newMa = 'P' + currentNum.toString().padStart(7, '0');

        const resultPhong = await client.query(
          `INSERT INTO phong (phong_ma, phong_ten, phong_succhua, tang_stt, dmp_ma, lp_ma, ndv_ma, is_dai_dien, nhom_phong_ma)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *;`,
          [newMa, ten, phong_succhua || null, tang_stt, dmp_ma || null, lp_ma || null, ndv_ma, isDaiDien, nhomPhongMa]
        );
        createdRooms.push(resultPhong.rows[0]);

        await client.query(
          `INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma) VALUES ($1, 'TTDP01')`,
          [newMa]
        );

        // Thêm bảng giá mặc định
        if (rates && rates.length > 0) {
          const rateValueStrings = [];
          const rateParams = [];
          let rateIndex = 1;
          
          rates.forEach((r) => {
            if (r.gp_giathue > 0) {
              const soLuong = isDaiDien ? totalRooms : 1;
              rateValueStrings.push(
                `($${rateIndex}, $${rateIndex + 1}, $${rateIndex + 2}, 'MẶC ĐỊNH', CURRENT_DATE, CURRENT_DATE, NULL, $${rateIndex + 3})`
              );
              rateParams.push(newMa, r.kg_ma, r.gp_giathue, soLuong);
              rateIndex += 4;
            }
          });
          
          if (rateValueStrings.length > 0) {
            await client.query(
              `INSERT INTO gia_phong (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_thoidiem, gp_ngaybatdau, gp_ngayketthuc, so_luong)
               VALUES ${rateValueStrings.join(', ')}`,
              rateParams
            );
          }
        }

        // Thêm các đợt giá đặc biệt
        if (dots && dots.length > 0) {
          for (const dot of dots) {
            for (const ct of dot.chi_tiet) {
              await client.query(
                `INSERT INTO gia_phong
                 (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_thoidiem, gp_ngaybatdau, gp_ngayketthuc)
                 VALUES ($1, $2, $3, $4, CURRENT_DATE, $5, $6)`,
                [newMa, ct.kg_ma, ct.gp_giathue, dot.ten_dot, dot.ngay_bat_dau, dot.ngay_ket_thuc]
              );
            }
          }
        }

        // Thêm tiện nghi
        if (amenities && amenities.length > 0) {
          const tnValueStrings = [];
          const tnParams = [];
          let tnIndex = 1;
          let phaCounter = Date.now();

          amenities.forEach((amenity) => {
            const images = amenity.images && amenity.images.length > 0 ? amenity.images : [null];
            images.forEach((img) => {
              const pha_ma = 'PHA' + String(phaCounter++).slice(-7);
              tnValueStrings.push(
                `($${tnIndex}, $${tnIndex + 1}, $${tnIndex + 2}, $${tnIndex + 3}, $${tnIndex + 4}, $${tnIndex + 5}, $${tnIndex + 6})`
              );
              tnParams.push(
                amenity.tn_ma, newMa, pha_ma,
                img ? img.link : null,
                img ? (img.anhchinh || false) : false,
                img ? img.mota : null,
                1
              );
              tnIndex += 7;
            });
          });

          if (tnValueStrings.length > 0) {
            await client.query(
              `INSERT INTO tiennghi_phong (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu)
               VALUES ${tnValueStrings.join(', ')}`,
              tnParams
            );
          }
        }
      };

      // ✅ CHẠY VÒNG LẶP TẠO PHÒNG (Đã áp dụng formatRoomName)
      if (mode === 'bulk') {
        const from = parseInt(tu_phong, 10);
        const to = parseInt(den_phong, 10);
        for (let i = from; i <= to; i++) {
          await createSinglePhong(formatRoomName(i), false, null);
        }
      } else if (mode === 'single') {
        await createSinglePhong(phong_ten, false, null);
      } else if (mode === 'representative') {
        const nhomPhongMa = 'GRP' + Date.now();
        const totalRooms = parseInt(den_phong, 10) - parseInt(tu_phong, 10) + 1;
        
        // Tạo phòng đại diện
        await createSinglePhong(phong_ten, true, nhomPhongMa, totalRooms);

        // Tạo các phòng con
        const from = parseInt(tu_phong, 10);
        const to = parseInt(den_phong, 10);
        for (let i = from; i <= to; i++) {
          await createSinglePhong(formatRoomName(i), false, nhomPhongMa, 1);
        }
      }

      await client.query('COMMIT');
      return createdRooms;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  update: async (id, data) => {
    const existing = await PhongModel.getById(id);
    if (!existing) throw new Error('Không tìm thấy phòng.');

    // Chặn không cho sửa phòng con trực tiếp (bắt buộc phải sửa qua phòng Đại diện)
    if (!existing.is_dai_dien && existing.nhom_phong_ma) {
      throw new Error('Đây là phòng vật lý thuộc phòng đại diện. Vui lòng sửa thông tin ở phòng Đại diện!');
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // 1. Cập nhật thông tin cơ bản
      let updated;
      let targetMas = [id]; // Mặc định chỉ update 1 phòng

      if (existing.is_dai_dien && existing.nhom_phong_ma) {
        // Nếu là Đại diện: Update sức chứa, danh mục, loại phòng, ngành dịch vụ cho TẤT CẢ phòng trong nhóm
        const { phong_succhua, dmp_ma, lp_ma, ndv_ma } = data;
        const query = `
          UPDATE phong 
          SET phong_succhua = $1, dmp_ma = $2, lp_ma = $3, ndv_ma = $4 
          WHERE nhom_phong_ma = $5 RETURNING *;
        `;
        const result = await client.query(query, [phong_succhua, dmp_ma, lp_ma, ndv_ma, existing.nhom_phong_ma]);
        updated = result.rows;
        
        // Lấy danh sách toàn bộ phòng con để lát nữa cập nhật trạng thái
        const childrenRes = await client.query(
          'SELECT phong_ma FROM phong WHERE nhom_phong_ma = $1', 
          [existing.nhom_phong_ma]
        );
        targetMas = childrenRes.rows.map(r => r.phong_ma);

        // Update tên riêng cho phòng mẹ
        await client.query(
          'UPDATE phong SET phong_ten = $1 WHERE phong_ma = $2',
          [data.phong_ten, id]
        );
      } else {
        // Nếu là phòng độc lập: Chỉ update 1 mình nó
        updated = await PhongModel.update(id, data);
      }

      // 2. ✅ TỰ ĐỘNG CHUYỂN TRẠNG THÁI SANG CHỜ DUYỆT (TTDP02) CHO TẤT CẢ CÁC PHÒNG BỊ ẢNH HƯỞNG
      const insertStatusQuery = `
        INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, yeu_cau_ks)
        VALUES ($1, 'TTDP02', 'Tự động chuyển sang chờ duyệt do có thay đổi thông tin.')
      `;
      
      for (const phongMa of targetMas) {
        await client.query(insertStatusQuery, [phongMa]);
      }

      await client.query('COMMIT');
      return updated;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  delete: async (id) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const existing = await PhongModel.getById(id);
      if (!existing) throw new Error('Không tìm thấy phòng cần xóa.');

      let targetMas = [id]; 
      
      // Nếu là phòng Đại diện, tập hợp toàn bộ ID của phòng Đại diện + Phòng con
      if (existing.is_dai_dien && existing.nhom_phong_ma) {
        const childrenRes = await client.query(
          'SELECT phong_ma FROM phong WHERE nhom_phong_ma = $1', 
          [existing.nhom_phong_ma]
        );
        targetMas = childrenRes.rows.map(r => r.phong_ma);
      }

      // 1. Xóa các dữ liệu liên quan trước (để tránh lỗi khóa ngoại nếu DB không có ON DELETE CASCADE)
      await client.query(`DELETE FROM chi_tiet_tt_duyet_phong WHERE phong_ma = ANY($1)`, [targetMas]);
      await client.query(`DELETE FROM gia_phong WHERE phong_ma = ANY($1)`, [targetMas]);
      await client.query(`DELETE FROM tiennghi_phong WHERE phong_ma = ANY($1)`, [targetMas]);

      // 2. Xóa phòng
      await client.query(`DELETE FROM phong WHERE phong_ma = ANY($1)`, [targetMas]);

      await client.query('COMMIT');
      
      const message = existing.is_dai_dien 
        ? `Đã xóa phòng Đại diện và ${targetMas.length - 1} phòng con thành công.` 
        : 'Đã xóa phòng thành công.';
        
      return { message };
    } catch (error) {
      await client.query('ROLLBACK');
      if (error.code === '23503') {
        throw new Error('Không thể xóa phòng này vì đang có dữ liệu ràng buộc (có thể là lịch sử đặt phòng).');
      }
      throw error;
    } finally {
      client.release();
    }
  },

  submitForApproval: async (id, yeu_cau_ks) => {
    const currentStatus = await pool.query(
      `SELECT ttdp_ma FROM chi_tiet_tt_duyet_phong WHERE phong_ma = $1 ORDER BY thoigian DESC LIMIT 1`,
      [id]
    );
    const status = currentStatus.rows[0]?.ttdp_ma;
    if (status !== 'TTDP01' && status !== 'TTDP04') {
      throw new Error('Chỉ có thể gửi duyệt khi phòng đang ở trạng thái Chưa gửi duyệt hoặc Bị đình chỉ.');
    }
    await PhongModel.insertTrangThai({ phong_ma: id, ttdp_ma: 'TTDP02', yeu_cau_ks });
    return { message: 'Đã gửi duyệt thành công!' };
  },

  expandRoomList: async (client, phongMas) => {
    if (!phongMas || phongMas.length === 0) return [];
    const res = await client.query(
      `SELECT phong_ma FROM phong 
       WHERE nhom_phong_ma IN (
           SELECT nhom_phong_ma FROM phong WHERE phong_ma = ANY($1) AND is_dai_dien = true
       )
       OR phong_ma = ANY($1)`,
      [phongMas]
    );
    return [...new Set(res.rows.map(r => r.phong_ma))];
  },

  bulkUpdateGia: async (phongMas, dataArray, ngayApDung) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const targetMas = await PhongService.expandRoomList(client, phongMas);
      if (targetMas.length === 0) throw new Error('Không có phòng hợp lệ để cập nhật.');

      const dateObj = new Date(ngayApDung);
      dateObj.setDate(dateObj.getDate() - 1);
      const ngayKetThucCu = dateObj.toISOString().split('T')[0];

      for (const phongMa of targetMas) {
        const pRes = await client.query('SELECT is_dai_dien, nhom_phong_ma FROM phong WHERE phong_ma = $1', [phongMa]);
        const phong = pRes.rows[0];
        let soLuong = 1;
        
        if (phong?.is_dai_dien && phong?.nhom_phong_ma) {
           const countRes = await client.query('SELECT COUNT(*) as total FROM phong WHERE nhom_phong_ma = $1 AND is_dai_dien = false', [phong.nhom_phong_ma]);
           soLuong = parseInt(countRes.rows[0].total) || 1;
        }

        await client.query(
          `UPDATE gia_phong SET gp_ngayketthuc = $1 
           WHERE phong_ma = $2 AND gp_ten_dot = 'MẶC ĐỊNH' AND gp_ngayketthuc IS NULL`,
          [ngayKetThucCu, phongMa]
        );

        for (const item of dataArray) {
          if (item.gp_giathue > 0) {
            await client.query(
              `INSERT INTO gia_phong (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_thoidiem, gp_ngaybatdau, gp_ngayketthuc, so_luong) 
               VALUES ($1, $2, $3, 'MẶC ĐỊNH', CURRENT_DATE, $4, NULL, $5)`,
              [phongMa, item.kg_ma, item.gp_giathue, ngayApDung, soLuong]
            );
          }
        }
      }
      await client.query('COMMIT');
      return targetMas.length;
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  },

  bulkUpdateTienNghi: async (phongMas, tn_ma, mota, anhchinh, fileInfo) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const targetMas = await PhongService.expandRoomList(client, phongMas);
      if (targetMas.length === 0) throw new Error('Không có phòng hợp lệ để cập nhật.');

      for (const phongMa of targetMas) {
        const checkRes = await client.query(
          'SELECT 1 FROM tiennghi_phong WHERE phong_ma = $1 AND tn_ma = $2 LIMIT 1',
          [phongMa, tn_ma]
        );
        
        if (checkRes.rows.length === 0) {
          const pha_ma = 'PHA' + crypto.randomBytes(4).toString('hex').slice(0, 7).toUpperCase();
          const pha_link = fileInfo ? `/uploads/tiennghi_phong/${fileInfo.filename}` : null;
          
          await client.query(
            `INSERT INTO tiennghi_phong (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu)
             VALUES ($1, $2, $3, $4, $5, $6, 1)`,
            [tn_ma, phongMa, pha_ma, pha_link, anhchinh, mota || '']
          );
        }
      }
      await client.query('COMMIT');
      return targetMas.length;
    } catch (e) {
      await client.query('ROLLBACK');
      if (fileInfo) {
        const filePath = path.join(__dirname, '../../../public/uploads/tiennghi_phong', fileInfo.filename);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      }
      throw e;
    } finally {
      client.release();
    }
  },
  getByKhachSan: async (ksMa) => {
    if (!ksMa) throw new Error('Thiếu mã khách sạn.');
    return await PhongModel.getByKhachSan(ksMa);
  },
};

module.exports = PhongService;