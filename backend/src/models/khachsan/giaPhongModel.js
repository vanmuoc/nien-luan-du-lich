// src/models/khachsan/giaPhongModel.js
const db = require('../../config/db');

const TABLE = 'gia_phong';
const COLUMNS = 'gp_id, phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_thoidiem, gp_ngaybatdau, gp_ngayketthuc, so_luong';

/**
 * Bảng giá phòng. Chỉ SQL + map row (BE-MD-01).
 * Các hàm ghi nhận `client` để service chạy trong một transaction (BE-SV-03).
 */
const GiaPhongModel = {
  /** Phòng thuộc khách sạn đang đăng nhập: phòng → tầng → khu (BE-AUTH-10). */
  findOwnedRoom: async (phongMa, ksMa, client = db) => {
    const { rows } = await client.query(
      `SELECT p.phong_ma, p.is_dai_dien, p.nhom_phong_ma, p.ndv_ma
         FROM phong p
         JOIN tang t ON t.tang_stt = p.tang_stt
         JOIN khu k ON k.khu_ma = t.khu_ma
        WHERE p.phong_ma = $1 AND k.ks_ma = $2`,
      [phongMa, ksMa]
    );
    return rows[0] || null;
  },

  getRoomGroup: async (phongMa, client = db) => {
    const { rows } = await client.query(
      'SELECT phong_ma, is_dai_dien, nhom_phong_ma FROM phong WHERE phong_ma = $1',
      [phongMa]
    );
    return rows[0] || null;
  },

  /** Tất cả phòng trong cùng nhóm (gồm cả phòng đại diện). */
  getGroupRoomIds: async (nhomPhongMa, client = db) => {
    const { rows } = await client.query(
      'SELECT phong_ma FROM phong WHERE nhom_phong_ma = $1 ORDER BY phong_ma ASC',
      [nhomPhongMa]
    );
    return rows.map((row) => row.phong_ma);
  },

  /** Giá mặc định đang có hiệu lực tại `ngayXem`. */
  getGiaMacDinh: async (phongMa, ngayXem) => {
    const { rows } = await db.query(
      `SELECT kg_ma, gp_giathue, so_luong, gp_ngaybatdau
         FROM ${TABLE}
        WHERE phong_ma = $1
          AND gp_ten_dot = 'MẶC ĐỊNH'
          AND (gp_ngaybatdau <= $2 OR gp_ngaybatdau IS NULL)
          AND (gp_ngayketthuc IS NULL OR gp_ngayketthuc >= $2)
        ORDER BY gp_id ASC`,
      [phongMa, ngayXem]
    );
    return rows;
  },

  getLichSuGia: async (phongMa) => {
    const { rows } = await db.query(
      `SELECT ${COLUMNS} FROM ${TABLE}
        WHERE phong_ma = $1
        ORDER BY gp_ngaybatdau DESC NULLS LAST, gp_id DESC
        LIMIT 1000`,
      [phongMa]
    );
    return rows;
  },

  /**
   * Giá mặc định **đang mở** (chưa có ngày kết thúc) của nhiều phòng.
   * Dùng cho tổng hợp hàng loạt: đây chính là các dòng sẽ bị đóng khi lưu giá mới.
   * Nếu dữ liệu cũ có nhiều dòng mở cùng khung giờ, lấy dòng mới nhất.
   */
  listOpenMacDinhByRooms: async (phongMas, client = db) => {
    if (!phongMas.length) return [];
    const { rows } = await client.query(
      `SELECT DISTINCT ON (phong_ma, kg_ma)
              phong_ma, kg_ma, gp_giathue, gp_ngaybatdau
         FROM ${TABLE}
        WHERE phong_ma = ANY($1)
          AND gp_ten_dot = 'MẶC ĐỊNH'
          AND gp_ngayketthuc IS NULL
        ORDER BY phong_ma, kg_ma, gp_ngaybatdau DESC NULLS LAST, gp_id DESC`,
      [phongMas]
    );
    return rows;
  },

  /** % chiết khấu sàn mới nhất cho ngành dịch vụ của phòng. */
  getChiecKhauPhanTram: async (ndvMa, stmdtlMa) => {
    if (!ndvMa) return 0;
    const { rows } = await db.query(
      `SELECT pcks_phantram
         FROM phichieckhausan
        WHERE ndv_ma = $1 AND stmdtl_ma = $2
        ORDER BY pcks_thoidiem DESC
        LIMIT 1`,
      [ndvMa, stmdtlMa]
    );
    return rows[0] ? Number(rows[0].pcks_phantram) || 0 : 0;
  },

  checkOverlapDotGia: async (client, phongMa, ngayBatDau, ngayKetThuc) => {
    const { rows } = await client.query(
      `SELECT gp_id FROM ${TABLE}
        WHERE phong_ma = $1 AND gp_ten_dot <> 'MẶC ĐỊNH'
          AND gp_ngaybatdau <= $3 AND gp_ngayketthuc >= $2
        LIMIT 1`,
      [phongMa, ngayBatDau, ngayKetThuc]
    );
    return rows.length > 0;
  },

  checkTrungTenDot: async (client, phongMa, tenDot) => {
    const { rows } = await client.query(
      `SELECT 1 FROM ${TABLE} WHERE phong_ma = $1 AND gp_ten_dot = $2 LIMIT 1`,
      [phongMa, tenDot]
    );
    return rows.length > 0;
  },

  /**
   * Dòng giá mặc định **đang mở** của đúng một khung giờ — dòng sẽ được sửa
   * hoặc đóng khi lưu bảng giá. Dữ liệu cũ có thể có nhiều dòng mở cùng khung
   * giờ, lấy dòng mới nhất (giống `listOpenMacDinhByRooms`).
   */
  getOpenMacDinhByKg: async (client, phongMa, kgMa) => {
    const { rows } = await client.query(
      `SELECT gp_id, gp_giathue, gp_ngaybatdau
         FROM ${TABLE}
        WHERE phong_ma = $1 AND kg_ma = $2
          AND gp_ten_dot = 'MẶC ĐỊNH'
          AND gp_ngayketthuc IS NULL
        ORDER BY gp_ngaybatdau DESC NULLS LAST, gp_id DESC
        LIMIT 1`,
      [phongMa, kgMa]
    );
    return rows[0] || null;
  },

  /**
   * Đổi số tiền của dòng giá mặc định chưa có hiệu lực (ghi đè).
   * Giữ nguyên `gp_ngaybatdau` để không đụng tới khoảng giá đã qua.
   */
  updateMacDinhGia: async (client, { gp_id, gp_giathue, so_luong }) => {
    await client.query(
      `UPDATE ${TABLE} SET gp_giathue = $1, so_luong = $2 WHERE gp_id = $3`,
      [gp_giathue, so_luong, gp_id]
    );
  },

  /**
   * Đóng dòng giá mặc định đang mở của **đúng một khung giờ**.
   * Cập nhật hàng loạt chỉ được đụng khung giờ có nhập giá, không làm mất
   * giá của các khung giờ còn lại.
   */
  closeOpenMacDinhByKg: async (client, phongMa, kgMa, ngayKetThuc) => {
    await client.query(
      `UPDATE ${TABLE} SET gp_ngayketthuc = $1
        WHERE phong_ma = $2 AND kg_ma = $3
          AND gp_ten_dot = 'MẶC ĐỊNH' AND gp_ngayketthuc IS NULL`,
      [ngayKetThuc, phongMa, kgMa]
    );
  },

  insertMacDinh: async (client, data) => {
    await client.query(
      `INSERT INTO ${TABLE}
         (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_thoidiem, gp_ngaybatdau, gp_ngayketthuc, so_luong)
       VALUES ($1, $2, $3, 'MẶC ĐỊNH', CURRENT_DATE, $4, NULL, $5)`,
      [data.phong_ma, data.kg_ma, data.gp_giathue, data.ngay_bat_dau, data.so_luong]
    );
  },

  insertDotGia: async (client, data) => {
    await client.query(
      `INSERT INTO ${TABLE}
         (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_thoidiem, gp_ngaybatdau, gp_ngayketthuc)
       VALUES ($1, $2, $3, $4, CURRENT_DATE, $5, $6)`,
      [data.phong_ma, data.kg_ma, data.gp_giathue, data.ten_dot, data.ngay_bat_dau, data.ngay_ket_thuc]
    );
  },

  deleteByTenDot: async (client, phongMas, tenDot) => {
    const { rowCount } = await client.query(
      `DELETE FROM ${TABLE} WHERE phong_ma = ANY($1) AND gp_ten_dot = $2`,
      [phongMas, tenDot]
    );
    return rowCount;
  },
};

module.exports = GiaPhongModel;
