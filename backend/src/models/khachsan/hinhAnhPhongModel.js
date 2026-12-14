// src/models/khachsan/hinhAnhPhongModel.js
const db = require('../../config/db');

const TABLE = 'hinhanhphong';

/**
 * Ảnh phòng độc lập (bảng `hinhanhphong`). Chỉ SQL + map row (BE-MD-01).
 * Các hàm nhận `client` để service chạy trong transaction (BE-TX-03).
 */
const HinhAnhPhongModel = {
  /**
   * Ảnh **hiệu lực** của một phòng: phòng vật lý đọc ảnh của phòng đại diện
   * cùng `nhom_phong_ma`; phòng đại diện/phòng độc lập đọc của chính nó.
   * Sắp theo thứ tự người dùng đặt; ảnh chính do FE đưa lên đầu gallery.
   */
  getByPhong: async (phongMa) => {
    const { rows } = await db.query(
      `SELECT hp.haphong_ma, hp.haphong_link, hp.haphong_anhchinh,
              hp.haphong_mota, hp.haphong_sothutu, hp.phong_ma
         FROM ${TABLE} hp
        WHERE hp.phong_ma = COALESCE(
                (SELECT r.phong_ma
                   FROM phong p
                   JOIN phong r
                     ON r.nhom_phong_ma = p.nhom_phong_ma
                    AND r.is_dai_dien = TRUE
                  WHERE p.phong_ma = $1
                  LIMIT 1),
                $1)
        ORDER BY hp.haphong_sothutu ASC, hp.haphong_ma ASC
        LIMIT 200`,
      [phongMa]
    );
    return rows;
  },

  /** Phòng thuộc khách sạn đang đăng nhập (BE-AUTH-10). */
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

  /** Một ảnh kèm mã phòng, chỉ trả khi phòng thuộc khách sạn đang đăng nhập. */
  findOwnedImage: async (haphongMa, ksMa, client = db) => {
    const { rows } = await client.query(
      `SELECT hp.haphong_ma, hp.haphong_link, hp.haphong_anhchinh,
              hp.haphong_mota, hp.haphong_sothutu, hp.phong_ma, k.ks_ma
         FROM ${TABLE} hp
         JOIN phong p ON p.phong_ma = hp.phong_ma
         JOIN tang t ON t.tang_stt = p.tang_stt
         JOIN khu k ON k.khu_ma = t.khu_ma
        WHERE hp.haphong_ma = $1 AND k.ks_ma = $2`,
      [haphongMa, ksMa]
    );
    return rows[0] || null;
  },

  /** Thông tin nhóm phòng, dùng để chặn ghi trên phòng vật lý. */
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
      `SELECT ttdp_ma
         FROM chi_tiet_tt_duyet_phong
        WHERE phong_ma = $1
        ORDER BY thoigian DESC, id DESC
        LIMIT 1`,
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

  /** Toàn bộ ảnh ghi trực tiếp trên một phòng (không quy về đại diện). */
  listByPhong: async (phongMa, client = db) => {
    const { rows } = await client.query(
      `SELECT haphong_ma, haphong_link, haphong_anhchinh, haphong_mota,
              haphong_sothutu, phong_ma
         FROM ${TABLE}
        WHERE phong_ma = $1
        ORDER BY haphong_sothutu ASC, haphong_ma ASC
        LIMIT 200`,
      [phongMa]
    );
    return rows;
  },

  /** Đường dẫn ảnh của nhiều phòng (dùng khi xoá phòng để dọn file). */
  listLinksByRooms: async (phongMas, client = db) => {
    if (!Array.isArray(phongMas) || phongMas.length === 0) return [];
    const { rows } = await client.query(
      `SELECT DISTINCT haphong_link
         FROM ${TABLE}
        WHERE phong_ma = ANY($1)
          AND haphong_link IS NOT NULL
          AND haphong_link <> ''`,
      [phongMas]
    );
    return rows.map((row) => row.haphong_link);
  },

  insert: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO ${TABLE}
         (haphong_ma, haphong_link, haphong_anhchinh, haphong_mota,
          haphong_sothutu, phong_ma)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        data.haphong_ma,
        data.haphong_link ?? null,
        data.haphong_anhchinh ?? false,
        data.haphong_mota ?? null,
        data.haphong_sothutu ?? 0,
        data.phong_ma,
      ]
    );
    return rows[0];
  },

  /** Bỏ cờ ảnh chính của phòng, trừ ảnh `exceptId` nếu có. */
  clearMain: async (phongMa, client = db, exceptId = null) => {
    await client.query(
      `UPDATE ${TABLE}
          SET haphong_anhchinh = FALSE
        WHERE phong_ma = $1
          AND haphong_anhchinh IS TRUE
          AND ($2::varchar IS NULL OR haphong_ma <> $2)`,
      [phongMa, exceptId]
    );
  },

  /** Cập nhật mô tả/ảnh chính; chỉ ghi trường có trong `payload`. */
  update: async (client, haphongMa, payload = {}) => {
    const sets = [];
    const params = [];

    if (payload.haphong_mota !== undefined) {
      params.push(payload.haphong_mota);
      sets.push(`haphong_mota = $${params.length}`);
    }
    if (payload.haphong_anhchinh !== undefined) {
      params.push(payload.haphong_anhchinh);
      sets.push(`haphong_anhchinh = $${params.length}`);
    }
    if (!sets.length) return null;

    params.push(haphongMa);
    const { rows } = await client.query(
      `UPDATE ${TABLE}
          SET ${sets.join(', ')}
        WHERE haphong_ma = $${params.length}
        RETURNING *`,
      params
    );
    return rows[0] || null;
  },

  updateOrder: async (client, phongMa, haphongMa, soThuTu) => {
    await client.query(
      `UPDATE ${TABLE}
          SET haphong_sothutu = $1
        WHERE phong_ma = $2 AND haphong_ma = $3`,
      [soThuTu, phongMa, haphongMa]
    );
  },

  remove: async (client, haphongMa) => {
    const { rows } = await client.query(
      `DELETE FROM ${TABLE}
        WHERE haphong_ma = $1
        RETURNING haphong_ma, haphong_link, haphong_anhchinh, phong_ma`,
      [haphongMa]
    );
    return rows[0] || null;
  },

  /** Đưa ảnh đầu tiên còn lại (theo thứ tự) thành ảnh chính. */
  setFirstAsMain: async (client, phongMa) => {
    await client.query(
      `UPDATE ${TABLE}
          SET haphong_anhchinh = TRUE
        WHERE haphong_ma = (
                SELECT haphong_ma
                  FROM ${TABLE}
                 WHERE phong_ma = $1
                 ORDER BY haphong_sothutu ASC, haphong_ma ASC
                 LIMIT 1
              )`,
      [phongMa]
    );
  },

  /** Đếm số dòng (ảnh phòng + ảnh tiện nghi) còn trỏ tới cùng một URL. */
  countLinkReferences: async (link) => {
    const { rows } = await db.query(
      `SELECT (
                (SELECT COUNT(*)::int FROM ${TABLE} WHERE haphong_link = $1)
              + (SELECT COUNT(*)::int FROM tiennghi_phong WHERE pha_link = $1)
              ) AS total`,
      [link]
    );
    return rows[0]?.total || 0;
  },
};

module.exports = HinhAnhPhongModel;
