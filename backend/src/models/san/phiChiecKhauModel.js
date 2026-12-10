// src/models/san/phiChiecKhauModel.js
const db = require('../../config/db');

const PhiChiecKhauModel = {
  /** Ghi một mức phí mới (bảng lưu lịch sử theo thời điểm). */
  insertFee: async ({ ndv_ma, stmdtl_ma, pcks_phantram }, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO phichieckhausan (pcks_thoidiem, pcks_phantram, ndv_ma, stmdtl_ma)
       VALUES (CURRENT_TIMESTAMP, $1, $2, $3)
       RETURNING pcks_thoidiem, pcks_phantram, ndv_ma, stmdtl_ma`,
      [pcks_phantram, ndv_ma, stmdtl_ma]
    );
    return rows[0];
  },

  /** Mức phí gần nhất của một ngành trong một sàn. */
  getLatestFee: async (ndvMa, stmdtlMa) => {
    const { rows } = await db.query(
      `SELECT pcks_thoidiem, pcks_phantram, ndv_ma, stmdtl_ma
         FROM phichieckhausan
        WHERE ndv_ma = $1 AND stmdtl_ma = $2
        ORDER BY pcks_thoidiem DESC
        LIMIT 1`,
      [ndvMa, stmdtlMa]
    );
    return rows[0] || null;
  },
};

module.exports = PhiChiecKhauModel;
