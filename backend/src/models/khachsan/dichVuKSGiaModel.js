// src/models/khachsan/dichVuKSGiaModel.js
const db = require('../../config/db');

const TABLE = 'gia_dich_vu';
// Giữ giờ tường của DB dưới dạng chuỗi (không đổi múi giờ khi serialize).
const COLUMNS = `gdv_ma,
  to_char(gdv_thoidiem, 'YYYY-MM-DD"T"HH24:MI') AS gdv_thoidiem,
  gdv_gia, dvks_ma`;

/** Các mốc giá của dịch vụ khách sạn. Chỉ SQL + map row (BE-MD-01). */
const DichVuKSGiaModel = {
  /** Mốc mới nhất trước (FE-PAG: trang chi tiết chỉ hiện tối đa 200 mốc). */
  getByDvks: async (dvksMa) => {
    const { rows } = await db.query(
      `SELECT ${COLUMNS} FROM ${TABLE}
        WHERE dvks_ma = $1
        ORDER BY gdv_thoidiem DESC NULLS LAST, gdv_ma DESC
        LIMIT 200`,
      [dvksMa]
    );
    return rows;
  },

  getById: async (id, dvksMa) => {
    const { rows } = await db.query(
      `SELECT ${COLUMNS} FROM ${TABLE} WHERE gdv_ma = $1 AND dvks_ma = $2`,
      [id, dvksMa]
    );
    return rows[0] || null;
  },

  /** `thoidiem` null ⇒ lấy thời điểm hiện tại (giờ tường của server). */
  insert: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO ${TABLE} (gdv_ma, gdv_thoidiem, gdv_gia, dvks_ma)
       VALUES ($1, COALESCE($2::timestamp, NOW()::timestamp), $3, $4)
       RETURNING ${COLUMNS}`,
      [data.gdv_ma, data.gdv_thoidiem ?? null, data.gdv_gia, data.dvks_ma]
    );
    return rows[0];
  },

  update: async (id, data, client = db) => {
    const { rows } = await client.query(
      `UPDATE ${TABLE}
          SET gdv_thoidiem = COALESCE($1::timestamp, NOW()::timestamp), gdv_gia = $2
        WHERE gdv_ma = $3 RETURNING ${COLUMNS}`,
      [data.gdv_thoidiem ?? null, data.gdv_gia, id]
    );
    return rows[0] || null;
  },

  remove: async (id, client = db) => {
    const { rows } = await client.query(
      `DELETE FROM ${TABLE} WHERE gdv_ma = $1 RETURNING ${COLUMNS}`,
      [id]
    );
    return rows[0] || null;
  },
};

module.exports = DichVuKSGiaModel;
