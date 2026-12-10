// backend/src/models/maGiamGiaSanModel.js
const pool = require('../../config/db'); 

const MaGiamGiaSanModel = {
  // 1. Lấy tất cả mã giảm giá
  getAll: async () => {
    const query = `
      SELECT 
        m.MGG_San_Ma AS "MGG_San_Ma",
        m.MGG_San_Ten AS "MGG_San_Ten",
        m.MGG_San_Mota AS "MGG_San_Mota",
        m.MGG_San_HinhAnh AS "MGG_San_HinhAnh",
        m.MGG_San_TrangThai AS "MGG_San_TrangThai",
        m.MGG_San_ThoiDiemBatDau AS "MGG_San_ThoiDiemBatDau",
        m.MGG_San_ThoiDiemKetThuc AS "MGG_San_ThoiDiemKetThuc",
        m.MGG_San_GiaTriDonToiThieu AS "MGG_San_GiaTriDonToiThieu",
        m.MGG_San_SoLuongConLai AS "MGG_San_SoLuongConLai",
        m.MGG_San_PhanTramGiam AS "MGG_San_PhanTramGiam",
        m.MGG_San_SoLuongBanDau AS "MGG_San_SoLuongBanDau",
        m.mgg_san_sotiengiamtoidamoilan AS "MGG_San_SoTienToiDaMoiLan", 
        m.STMDTL_Ma AS "STMDTL_Ma",
        s.STMDTL_Ten AS "Ten_San"
      FROM MaGiamGiaSan m
      LEFT JOIN SanThuongMaiDienTuDuLich s ON m.STMDTL_Ma = s.STMDTL_Ma
      ORDER BY m.MGG_San_ThoiDiemBatDau DESC
    `;
    const result = await pool.query(query);
    return result.rows;
  },

  // 2. Lấy chi tiết 1 mã giảm giá
  getById: async (id) => {
    const query = `
      SELECT 
        MGG_San_Ma AS "MGG_San_Ma",
        MGG_San_Ten AS "MGG_San_Ten",
        MGG_San_Mota AS "MGG_San_Mota",
        MGG_San_HinhAnh AS "MGG_San_HinhAnh",
        MGG_San_TrangThai AS "MGG_San_TrangThai",
        MGG_San_ThoiDiemBatDau AS "MGG_San_ThoiDiemBatDau",
        MGG_San_ThoiDiemKetThuc AS "MGG_San_ThoiDiemKetThuc",
        MGG_San_GiaTriDonToiThieu AS "MGG_San_GiaTriDonToiThieu",
        MGG_San_SoLuongConLai AS "MGG_San_SoLuongConLai",
        MGG_San_PhanTramGiam AS "MGG_San_PhanTramGiam",
        MGG_San_SoLuongBanDau AS "MGG_San_SoLuongBanDau",
        mgg_san_sotiengiamtoidamoilan AS "MGG_San_SoTienToiDaMoiLan",
        STMDTL_Ma AS "STMDTL_Ma"
      FROM MaGiamGiaSan 
      WHERE MGG_San_Ma = $1
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  },

  // 3. Tạo mới mã giảm giá
  create: async (data) => {
    const {
      MGG_San_Ma, MGG_San_Ten, MGG_San_Mota, MGG_San_HinhAnh,
      MGG_San_TrangThai, MGG_San_ThoiDiemBatDau, MGG_San_ThoiDiemKetThuc,
      MGG_San_GiaTriDonToiThieu, MGG_San_SoLuongConLai, MGG_San_PhanTramGiam,
      MGG_San_SoLuongBanDau, MGG_San_SoTienToiDaMoiLan, STMDTL_Ma 
    } = data;

    const query = `
      INSERT INTO MaGiamGiaSan (
        MGG_San_Ma, MGG_San_Ten, MGG_San_Mota, MGG_San_HinhAnh, 
        MGG_San_TrangThai, MGG_San_ThoiDiemBatDau, MGG_San_ThoiDiemKetThuc, 
        MGG_San_GiaTriDonToiThieu, MGG_San_SoLuongConLai, MGG_San_PhanTramGiam, 
        MGG_San_SoLuongBanDau, mgg_san_sotiengiamtoidamoilan, STMDTL_Ma
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *;
    `;
    const values = [
      MGG_San_Ma, MGG_San_Ten, MGG_San_Mota, MGG_San_HinhAnh,
      MGG_San_TrangThai, MGG_San_ThoiDiemBatDau || null, MGG_San_ThoiDiemKetThuc || null,
      MGG_San_GiaTriDonToiThieu || 0, MGG_San_SoLuongConLai || 0, MGG_San_PhanTramGiam || 0,
      MGG_San_SoLuongBanDau || 0, MGG_San_SoTienToiDaMoiLan || 0, STMDTL_Ma
    ];
    
    const result = await pool.query(query, values);
    return result.rows[0];
  },

  // 4. Cập nhật mã giảm giá
  update: async (id, data) => {
    const {
      MGG_San_Ten, MGG_San_Mota, MGG_San_HinhAnh,
      MGG_San_TrangThai, MGG_San_ThoiDiemBatDau, MGG_San_ThoiDiemKetThuc,
      MGG_San_GiaTriDonToiThieu, MGG_San_SoLuongConLai, MGG_San_PhanTramGiam,
      MGG_San_SoLuongBanDau, MGG_San_SoTienToiDaMoiLan, STMDTL_Ma 
    } = data;

    const query = `
      UPDATE MaGiamGiaSan 
      SET 
        MGG_San_Ten = $1, MGG_San_Mota = $2, MGG_San_HinhAnh = $3, 
        MGG_San_TrangThai = $4, MGG_San_ThoiDiemBatDau = $5, MGG_San_ThoiDiemKetThuc = $6, 
        MGG_San_GiaTriDonToiThieu = $7, MGG_San_SoLuongConLai = $8, MGG_San_PhanTramGiam = $9, 
        MGG_San_SoLuongBanDau = $10, mgg_san_sotiengiamtoidamoilan = $11, STMDTL_Ma = $12
      WHERE MGG_San_Ma = $13
      RETURNING *;
    `;
    const values = [
      MGG_San_Ten, MGG_San_Mota, MGG_San_HinhAnh,
      MGG_San_TrangThai, MGG_San_ThoiDiemBatDau || null, MGG_San_ThoiDiemKetThuc || null,
      MGG_San_GiaTriDonToiThieu, MGG_San_SoLuongConLai, MGG_San_PhanTramGiam,
      MGG_San_SoLuongBanDau, MGG_San_SoTienToiDaMoiLan, STMDTL_Ma, id 
    ];

    const result = await pool.query(query, values);
    return result.rows[0];
  },

  // 5. Xóa mã giảm giá
  delete: async (id) => {
    const query = `DELETE FROM MaGiamGiaSan WHERE MGG_San_Ma = $1 RETURNING *`;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }
};

module.exports = MaGiamGiaSanModel;