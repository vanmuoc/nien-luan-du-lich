// backend/src/models/khachsan/maGiamGiaKhachSanModel.js
const pool = require('../../config/db');

const MaGiamGiaKhachSanModel = {
  // 1. Lấy tất cả mã giảm giá của một khách sạn cụ thể
  getAllByKs: async (ksMa) => {
    const query = `
      SELECT 
        mgg_ks_ma AS "MGG_KS_Ma",
        mgg_ks_ten AS "MGG_KS_Ten",
        mgg_ks_mota AS "MGG_KS_Mota",
        mgg_ks_hinhanh AS "MGG_KS_HinhAnh",
        mgg_ks_trangthai AS "MGG_KS_TrangThai",
        mgg_ks_thoigianbatdau AS "MGG_KS_ThoiGianBatDau",
        mgg_ks_thoigianketthuc AS "MGG_KS_ThoiGianKetThuc",
        mgg_ks_giatritoithieu AS "MGG_KS_GiaTriDonToiThieu",
        mgg_ks_soluongconlai AS "MGG_KS_SoLuongConLai",
        mgg_ks_phantram AS "MGG_KS_PhanTramGiam",
        mgg_ks_soluongbandau AS "MGG_KS_SoLuongBanDau",
        mgg_ks_tiengiamtoidamoilan AS "MGG_KS_SoTienToiDaMoiLan",
        ks_ma AS "KS_Ma"
      FROM magiamgiakhachsan
      WHERE ks_ma = $1
      ORDER BY mgg_ks_thoigianbatdau DESC
    `;
    const result = await pool.query(query, [ksMa]);
    return result.rows;
  },

  // 2. Lấy chi tiết 1 mã giảm giá
  getById: async (id) => {
    const query = `
      SELECT 
        mgg_ks_ma AS "MGG_KS_Ma",
        mgg_ks_ten AS "MGG_KS_Ten",
        mgg_ks_mota AS "MGG_KS_Mota",
        mgg_ks_hinhanh AS "MGG_KS_HinhAnh",
        mgg_ks_trangthai AS "MGG_KS_TrangThai",
        mgg_ks_thoigianbatdau AS "MGG_KS_ThoiGianBatDau",
        mgg_ks_thoigianketthuc AS "MGG_KS_ThoiGianKetThuc",
        mgg_ks_giatritoithieu AS "MGG_KS_GiaTriDonToiThieu",
        mgg_ks_soluongconlai AS "MGG_KS_SoLuongConLai",
        mgg_ks_phantram AS "MGG_KS_PhanTramGiam",
        mgg_ks_soluongbandau AS "MGG_KS_SoLuongBanDau",
        mgg_ks_tiengiamtoidamoilan AS "MGG_KS_SoTienToiDaMoiLan",
        ks_ma AS "KS_Ma"
      FROM magiamgiakhachsan 
      WHERE mgg_ks_ma = $1
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  },

  // 3. Tạo mới mã giảm giá
  create: async (data) => {
    const {
      MGG_KS_Ma, MGG_KS_Ten, MGG_KS_Mota, MGG_KS_HinhAnh,
      MGG_KS_TrangThai, MGG_KS_ThoiGianBatDau, MGG_KS_ThoiGianKetThuc,
      MGG_KS_GiaTriDonToiThieu, MGG_KS_SoLuongConLai, MGG_KS_PhanTramGiam,
      MGG_KS_SoLuongBanDau, MGG_KS_SoTienToiDaMoiLan, KS_Ma 
    } = data;

    const query = `
      INSERT INTO magiamgiakhachsan (
        mgg_ks_ma, mgg_ks_ten, mgg_ks_mota, mgg_ks_hinhanh, 
        mgg_ks_trangthai, mgg_ks_thoigianbatdau, mgg_ks_thoigianketthuc, 
        mgg_ks_giatritoithieu, mgg_ks_soluongconlai, mgg_ks_phantram, 
        mgg_ks_soluongbandau, mgg_ks_tiengiamtoidamoilan, ks_ma
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *;
    `;
    const values = [
      MGG_KS_Ma, MGG_KS_Ten, MGG_KS_Mota, MGG_KS_HinhAnh,
      MGG_KS_TrangThai, MGG_KS_ThoiGianBatDau || null, MGG_KS_ThoiGianKetThuc || null,
      MGG_KS_GiaTriDonToiThieu || 0, MGG_KS_SoLuongConLai || 0, MGG_KS_PhanTramGiam || 0,
      MGG_KS_SoLuongBanDau || 0, MGG_KS_SoTienToiDaMoiLan || 0, KS_Ma
    ];
    const result = await pool.query(query, values);
    return result.rows[0];
  },

  // 4. Cập nhật mã giảm giá
  update: async (id, data) => {
    const {
      MGG_KS_Ten, MGG_KS_Mota, MGG_KS_HinhAnh,
      MGG_KS_TrangThai, MGG_KS_ThoiGianBatDau, MGG_KS_ThoiGianKetThuc,
      MGG_KS_GiaTriDonToiThieu, MGG_KS_SoLuongConLai, MGG_KS_PhanTramGiam,
      MGG_KS_SoLuongBanDau, MGG_KS_SoTienToiDaMoiLan, KS_Ma 
    } = data;

    const query = `
      UPDATE magiamgiakhachsan 
      SET 
        mgg_ks_ten = $1, mgg_ks_mota = $2, mgg_ks_hinhanh = $3, 
        mgg_ks_trangthai = $4, mgg_ks_thoigianbatdau = $5, mgg_ks_thoigianketthuc = $6, 
        mgg_ks_giatritoithieu = $7, mgg_ks_soluongconlai = $8, mgg_ks_phantram = $9, 
        mgg_ks_soluongbandau = $10, mgg_ks_tiengiamtoidamoilan = $11, ks_ma = $12
      WHERE mgg_ks_ma = $13
      RETURNING *;
    `;
    const values = [
      MGG_KS_Ten, MGG_KS_Mota, MGG_KS_HinhAnh,
      MGG_KS_TrangThai, MGG_KS_ThoiGianBatDau || null, MGG_KS_ThoiGianKetThuc || null,
      MGG_KS_GiaTriDonToiThieu, MGG_KS_SoLuongConLai, MGG_KS_PhanTramGiam,
      MGG_KS_SoLuongBanDau, MGG_KS_SoTienToiDaMoiLan, KS_Ma, id 
    ];
    const result = await pool.query(query, values);
    return result.rows[0];
  },

  // 5. Xóa
  delete: async (id) => {
    const query = `DELETE FROM magiamgiakhachsan WHERE mgg_ks_ma = $1 RETURNING *`;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }
};

module.exports = MaGiamGiaKhachSanModel;