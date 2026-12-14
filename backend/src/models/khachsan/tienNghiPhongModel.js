// src/models/khachsan/tienNghiPhongModel.js
const db = require('../../config/db');

const TABLE = 'tiennghi_phong';

/**
 * Tiện nghi gắn với phòng (bảng `tiennghi_phong`). Chỉ SQL + map row (BE-MD-01).
 * Các hàm nhận `client` để service chạy trong transaction.
 */
const TienNghiPhongModel = {
  /**
   * Ảnh/chi tiết tiện nghi **hiệu lực** của một phòng, kèm tên tiện nghi gốc.
   * Phòng vật lý dùng tiện nghi của phòng đại diện cùng `nhom_phong_ma`;
   * phòng đại diện/phòng độc lập dùng của chính nó.
   */
  getByPhong: async (phongMa) => {
    const { rows } = await db.query(
      `SELECT tp.tn_ma, tn.tn_ten,
              tp.pha_ma, tp.pha_link, tp.pha_anhchinh, tp.pha_mota,
              tp.pha_sothutu, tp.tn_sothutu
         FROM ${TABLE} tp
         JOIN tien_nghi tn ON tn.tn_ma = tp.tn_ma
        WHERE tp.phong_ma = COALESCE(
                (SELECT r.phong_ma
                   FROM phong p
                   JOIN phong r
                     ON r.nhom_phong_ma = p.nhom_phong_ma
                    AND r.is_dai_dien = TRUE
                  WHERE p.phong_ma = $1
                  LIMIT 1),
                $1)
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
      `SELECT p.phong_ma, p.is_dai_dien, p.nhom_phong_ma,
              (SELECT r.phong_ma
                 FROM phong r
                WHERE r.nhom_phong_ma = p.nhom_phong_ma
                  AND r.is_dai_dien = TRUE
                LIMIT 1) AS dai_dien_ma
         FROM phong p
        WHERE p.phong_ma = $1`,
      [phongMa]
    );
    return rows[0] || null;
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
      `INSERT INTO ${TABLE} (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [
        data.tn_ma,
        data.phong_ma,
        data.pha_ma,
        data.pha_link ?? null,
        data.pha_anhchinh ?? false,
        data.pha_mota ?? null,
        data.pha_sothutu ?? 1,
        data.tn_sothutu ?? null,
      ]
    );
    return rows[0];
  },

  /** Mã tiện nghi đã gắn với phòng (dùng chặn trùng + nối thứ tự khi thêm mới). */
  listTienNghiMa: async (phongMa, client = db) => {
    const { rows } = await client.query(
      `SELECT DISTINCT tn_ma FROM ${TABLE} WHERE phong_ma = $1`,
      [phongMa]
    );
    return rows.map((row) => row.tn_ma);
  },

  /**
   * Đếm số phòng (đã quy về đại diện) đang có từng tiện nghi.
   * Dùng cho nhãn "x/N phòng" của hộp thoại hàng loạt.
   */
  countByRooms: async (phongMas, client = db) => {
    if (!phongMas.length) return [];
    const { rows } = await client.query(
      `SELECT tn_ma, COUNT(DISTINCT phong_ma)::int AS so_phong
         FROM ${TABLE}
        WHERE phong_ma = ANY($1)
        GROUP BY tn_ma`,
      [phongMas]
    );
    return rows;
  },

  /**
   * Trạng thái thứ tự hiện có để nối thêm tiện nghi/ảnh cho nhiều phòng:
   * `images` = thứ tự ảnh lớn nhất của từng cặp (phòng, tiện nghi) đã có,
   * `rooms`  = thứ tự tiện nghi lớn nhất của từng phòng.
   */
  getBulkOrderState: async (phongMas, tnMas, client = db) => {
    if (!phongMas.length) return { images: [], rooms: [] };
    const images = await client.query(
      `SELECT phong_ma, tn_ma,
              MAX(pha_sothutu)::int AS max_pha,
              MIN(tn_sothutu)::int AS tn_stt
         FROM ${TABLE}
        WHERE phong_ma = ANY($1) AND tn_ma = ANY($2)
        GROUP BY phong_ma, tn_ma`,
      [phongMas, tnMas]
    );
    const rooms = await client.query(
      `SELECT phong_ma, MAX(tn_sothutu)::int AS max_tn
         FROM ${TABLE}
        WHERE phong_ma = ANY($1)
        GROUP BY phong_ma`,
      [phongMas]
    );
    return { images: images.rows, rooms: rooms.rows };
  },

  /** Cặp (phòng, tiện nghi) đang tồn tại — dùng cho tổng hợp hàng loạt. */
  listPairsByRooms: async (phongMas, client = db) => {
    if (!phongMas.length) return [];
    const { rows } = await client.query(
      `SELECT DISTINCT phong_ma, tn_ma FROM ${TABLE} WHERE phong_ma = ANY($1)`,
      [phongMas]
    );
    return rows;
  },

  /** Vị trí kế tiếp khi nối thêm một ảnh vào tiện nghi của phòng. */
  nextImageSeq: async (phongMa, tnMa, client = db) => {
    const image = await client.query(
      `SELECT COALESCE(MAX(pha_sothutu) + 1, 0)::int AS pha_sothutu,
              MIN(tn_sothutu)::int AS tn_sothutu
         FROM ${TABLE} WHERE phong_ma = $1 AND tn_ma = $2`,
      [phongMa, tnMa]
    );
    let tnSoThuTu = image.rows[0]?.tn_sothutu;
    if (tnSoThuTu === null || tnSoThuTu === undefined) {
      const amenity = await client.query(
        `SELECT COALESCE(MAX(tn_sothutu) + 1, 0)::int AS tn_sothutu
           FROM ${TABLE} WHERE phong_ma = $1`,
        [phongMa]
      );
      tnSoThuTu = amenity.rows[0].tn_sothutu;
    }
    return {
      pha_sothutu: image.rows[0]?.pha_sothutu ?? 0,
      tn_sothutu: tnSoThuTu,
    };
  },

  removeByTienNghi: async (phongMa, tnMa, client = db) => {
    const { rows } = await client.query(
      `DELETE FROM ${TABLE} WHERE phong_ma = $1 AND tn_ma = $2 RETURNING pha_ma`,
      [phongMa, tnMa]
    );
    return rows;
  },

  /** Đổi thứ tự tiện nghi của phòng đại diện (phòng vật lý đọc ké). */
  updateAmenityOrder: async (client, phongMa, tnMa, soThuTu) => {
    await client.query(
      `UPDATE ${TABLE} SET tn_sothutu = $1 WHERE phong_ma = $2 AND tn_ma = $3`,
      [soThuTu, phongMa, tnMa]
    );
  },

  /**
   * Đổi thứ tự/ảnh chính của một ảnh của phòng đại diện (khớp theo link ảnh).
   * Dùng `IS NOT DISTINCT FROM` vì dòng tiện nghi chỉ có mô tả sẽ có `pha_link` NULL.
   */
  updateImageOrder: async (client, phongMa, tnMa, phaLink, soThuTu, anhChinh) => {
    await client.query(
      `UPDATE ${TABLE}
          SET pha_sothutu = $1, pha_anhchinh = $2
        WHERE phong_ma = $3 AND tn_ma = $4
          AND pha_link IS NOT DISTINCT FROM $5`,
      [soThuTu, anhChinh, phongMa, tnMa, phaLink]
    );
  },
};

module.exports = TienNghiPhongModel;
