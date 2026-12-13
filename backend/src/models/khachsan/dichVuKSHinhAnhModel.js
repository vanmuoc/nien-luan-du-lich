// src/models/khachsan/dichVuKSHinhAnhModel.js
const db = require('../../config/db');

const TABLE = 'dichvuks_hinhanh';
const COLUMNS = 'dvksha_ma, dvksha_link, dvksha_anhchinh, dvksha_mota, dvksha_sothutu, dvks_ma';

/** Ảnh của dịch vụ khách sạn. Chỉ SQL + map row (BE-MD-01). */
const DichVuKSHinhAnhModel = {
  /** Ảnh chính trước, rồi theo thứ tự tăng dần (trần 100 ảnh/dịch vụ). */
  getByDvks: async (dvksMa, client = db) => {
    const { rows } = await client.query(
      `SELECT ${COLUMNS} FROM ${TABLE}
        WHERE dvks_ma = $1
        ORDER BY dvksha_anhchinh DESC NULLS LAST, dvksha_sothutu ASC NULLS LAST, dvksha_ma ASC
        LIMIT 100`,
      [dvksMa]
    );
    return rows;
  },

  getById: async (id, dvksMa) => {
    const { rows } = await db.query(
      `SELECT ${COLUMNS} FROM ${TABLE} WHERE dvksha_ma = $1 AND dvks_ma = $2`,
      [id, dvksMa]
    );
    return rows[0] || null;
  },

  countByDvks: async (dvksMa, client = db) => {
    const { rows } = await client.query(
      `SELECT COUNT(*)::int AS total FROM ${TABLE} WHERE dvks_ma = $1`,
      [dvksMa]
    );
    return rows[0].total;
  },

  /** Bỏ cờ ảnh chính của mọi ảnh khác trong cùng dịch vụ. */
  clearMain: async (dvksMa, exceptId, client = db) => {
    await client.query(
      `UPDATE ${TABLE} SET dvksha_anhchinh = false
        WHERE dvks_ma = $1 AND dvksha_ma <> $2`,
      [dvksMa, exceptId]
    );
  },

  insert: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO ${TABLE}
        (dvksha_ma, dvksha_link, dvksha_anhchinh, dvksha_mota, dvksha_sothutu, dvks_ma)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING ${COLUMNS}`,
      [
        data.dvksha_ma,
        data.dvksha_link ?? null,
        data.dvksha_anhchinh ?? false,
        data.dvksha_mota ?? null,
        data.dvksha_sothutu ?? 0,
        data.dvks_ma,
      ]
    );
    return rows[0];
  },

  update: async (id, data, client = db) => {
    const { rows } = await client.query(
      `UPDATE ${TABLE}
          SET dvksha_link = $1, dvksha_anhchinh = $2, dvksha_mota = $3, dvksha_sothutu = $4
        WHERE dvksha_ma = $5 RETURNING ${COLUMNS}`,
      [
        data.dvksha_link ?? null,
        data.dvksha_anhchinh ?? false,
        data.dvksha_mota ?? null,
        data.dvksha_sothutu ?? 0,
        id,
      ]
    );
    return rows[0] || null;
  },

  remove: async (id, client = db) => {
    const { rows } = await client.query(
      `DELETE FROM ${TABLE} WHERE dvksha_ma = $1 RETURNING ${COLUMNS}`,
      [id]
    );
    return rows[0] || null;
  },
};

module.exports = DichVuKSHinhAnhModel;
