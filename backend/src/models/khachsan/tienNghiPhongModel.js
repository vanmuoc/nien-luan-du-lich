// src/models/khachsan/tienNghiPhongModel.js
const db = require('../../config/db');

const TABLE = 'tiennghi_phong';

/**
 * Tiện nghi gắn với phòng (bảng `tiennghi_phong`). Chỉ SQL + map row (BE-MD-01).
 * Các hàm nhận `client` để service chạy trong transaction.
 */
const TienNghiPhongModel = {
  /** Ảnh/chi tiết tiện nghi của một phòng, kèm tên tiện nghi gốc. */
  getByPhong: async (phongMa) => {
    const { rows } = await db.query(
      `SELECT tp.tn_ma, tn.tn_ten,
              tp.pha_ma, tp.pha_link, tp.pha_anhchinh, tp.pha_mota,
              tp.pha_sothutu, tp.tn_sothutu
         FROM ${TABLE} tp
         JOIN tien_nghi tn ON tn.tn_ma = tp.tn_ma
        WHERE tp.phong_ma = $1
        ORDER BY tp.tn_sothutu ASC, tn.tn_ten ASC, tp.pha_sothutu ASC, tp.pha_ma ASC
        LIMIT 1000`,
      [phongMa]
    );
    return rows;
  },

  /**
   * Phòng thuộc khách sạn đang đăng nhập: phòng → tầng → khu → khách sạn (BE-AUTH-10).
   * Bảng `phong` không có `ks_ma` nên phải đi qua chuỗi này.
   */
  findOwnedRoom: async (phongMa, ksMa, client = db) => {
    const { rows } = await client.query(
      `SELECT p.phong_ma
         FROM phong p
         JOIN tang t ON t.tang_stt = p.tang_stt
         JOIN khu k ON k.khu_ma = t.khu_ma
        WHERE p.phong_ma = $1 AND k.ks_ma = $2`,
      [phongMa, ksMa]
    );
    return rows[0] || null;
  },

  /** Thông tin nhóm phòng của một phòng (dùng cho cascade trạng thái duyệt). */
  getRoomGroup: async (client, phongMa) => {
    const { rows } = await client.query(
      'SELECT is_dai_dien, nhom_phong_ma FROM phong WHERE phong_ma = $1',
      [phongMa]
    );
    return rows[0] || null;
  },

  /** Các phòng con cùng nhóm với phòng đại diện. */
  getGroupRoomIds: async (client, nhomPhongMa) => {
    const { rows } = await client.query(
      'SELECT phong_ma FROM phong WHERE nhom_phong_ma = $1',
      [nhomPhongMa]
    );
    return rows.map((row) => row.phong_ma);
  },

  /** Phòng đại diện của nhóm (chỉ phòng này được ghi trạng thái duyệt). */
  getRepresentativeRoomId: async (client, nhomPhongMa) => {
    const { rows } = await client.query(
      'SELECT phong_ma FROM phong WHERE nhom_phong_ma = $1 AND is_dai_dien = TRUE LIMIT 1',
      [nhomPhongMa]
    );
    return rows[0]?.phong_ma || null;
  },

  getLatestStatus: async (client, phongMa) => {
    const { rows } = await client.query(
      `SELECT ttdp_ma FROM chi_tiet_tt_duyet_phong
        WHERE phong_ma = $1
        ORDER BY thoigian DESC, id DESC LIMIT 1`,
      [phongMa]
    );
    return rows[0]?.ttdp_ma || null;
  },

  insertStatus: async (client, phongMa, yeuCauKs) => {
    await client.query(
      `INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, yeu_cau_ks)
       VALUES ($1, 'TTDP02', $2)`,
      [phongMa, yeuCauKs]
    );
  },

  insertImage: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO ${TABLE} (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [
        data.tn_ma,
        data.phong_ma,
        data.pha_ma,
        data.pha_link ?? null,
        data.pha_anhchinh ?? false,
        data.pha_mota ?? null,
        data.pha_sothutu ?? 1,
      ]
    );
    return rows[0];
  },

  removeByTienNghi: async (phongMa, tnMa, client = db) => {
    const { rows } = await client.query(
      `DELETE FROM ${TABLE} WHERE phong_ma = $1 AND tn_ma = $2 RETURNING pha_ma`,
      [phongMa, tnMa]
    );
    return rows;
  },

  /** Đổi thứ tự tiện nghi trên tất cả phòng cùng nhóm. */
  updateAmenityOrder: async (client, phongMas, tnMa, soThuTu) => {
    await client.query(
      `UPDATE ${TABLE} SET tn_sothutu = $1 WHERE phong_ma = ANY($2) AND tn_ma = $3`,
      [soThuTu, phongMas, tnMa]
    );
  },

  /**
   * Đổi thứ tự/ảnh chính của một ảnh trên tất cả phòng cùng nhóm (khớp theo link ảnh).
   * Dùng `IS NOT DISTINCT FROM` vì dòng tiện nghi chỉ có mô tả sẽ có `pha_link` NULL.
   */
  updateImageOrder: async (client, phongMas, tnMa, phaLink, soThuTu, anhChinh) => {
    await client.query(
      `UPDATE ${TABLE}
          SET pha_sothutu = $1, pha_anhchinh = $2
        WHERE phong_ma = ANY($3) AND tn_ma = $4
          AND pha_link IS NOT DISTINCT FROM $5`,
      [soThuTu, anhChinh, phongMas, tnMa, phaLink]
    );
  },
};

module.exports = TienNghiPhongModel;
