// src/models/san/tienNghiModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');

const TABLE = 'tien_nghi';
const COLUMNS = 'tn_ma, tn_ten, tn_mota, tn_danhgia';

/**
 * Lọc theo khu vực sử dụng: tiện nghi đang gắn cho phòng hoặc sảnh của khách sạn
 * thuộc tỉnh / xã / khách sạn đã chọn.
 */
const buildLocationClause = ({ th_ma: thMa, xa_ma: xaMa, ks_ma: ksMa } = {}, params) => {
  if (!thMa && !xaMa && !ksMa) return '';

  const conditions = [];
  if (thMa) {
    params.push(thMa);
    conditions.push(`x.th_ma = $${params.length}`);
  }
  if (xaMa) {
    params.push(xaMa);
    conditions.push(`dc.xa_ma = $${params.length}`);
  }
  if (ksMa) {
    params.push(ksMa);
    conditions.push(`ks.ks_ma = $${params.length}`);
  }

  return `EXISTS (
    SELECT 1
      FROM (
        SELECT tp.tn_ma, p.tang_stt
          FROM tiennghi_phong tp
          JOIN phong p ON p.phong_ma = tp.phong_ma
        UNION ALL
        SELECT ts.tn_ma, s.tang_stt
          FROM tiennghi_sanh ts
          JOIN sanh s ON s.sanh_ma = ts.sanh_ma
      ) used
      JOIN tang tg ON tg.tang_stt = used.tang_stt
      JOIN khu k ON k.khu_ma = tg.khu_ma
      JOIN khachsan ks ON ks.ks_ma = k.ks_ma
      JOIN dia_chi dc ON dc.dc_ma = ks.dc_ma
      JOIN xa x ON x.xa_ma = dc.xa_ma
     WHERE used.tn_ma = tien_nghi.tn_ma
       AND ${conditions.join(' AND ')}
  )`;
};

const TienNghiModel = {
  /** Danh sách phân trang phía server (PERF-07). */
  getPage: async ({ limit, offset, q, th_ma, xa_ma, ks_ma }) => {
    const keyword = likePattern(q);
    const params = [];
    const clauses = [];

    if (keyword) {
      params.push(keyword);
      clauses.push(`(tn_ten ILIKE $${params.length} OR tn_ma ILIKE $${params.length})`);
    }

    const location = buildLocationClause({ th_ma, xa_ma, ks_ma }, params);
    if (location) clauses.push(location);

    const where = clauses.length ? ` WHERE ${clauses.join(' AND ')}` : '';

    const [items, count] = await Promise.all([
      db.query(
        `SELECT ${COLUMNS} FROM ${TABLE}${where}
          ORDER BY tn_ma ASC
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
      db.query(`SELECT COUNT(*)::int AS total FROM ${TABLE}${where}`, params),
    ]);

    return { items: items.rows, total: count.rows[0].total };
  },

  /** Bảng tra cứu cho dropdown — không phân trang, có trần 1000 dòng (§6.5). */
  getAllForLookup: async () => {
    const { rows } = await db.query(
      `SELECT ${COLUMNS} FROM ${TABLE} ORDER BY tn_ma ASC LIMIT 1000`
    );
    return rows;
  },

  getById: async (id) => {
    const { rows } = await db.query(`SELECT ${COLUMNS} FROM ${TABLE} WHERE tn_ma = $1`, [id]);
    return rows[0] || null;
  },

  insert: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO ${TABLE} (tn_ma, tn_ten, tn_mota)
       VALUES ($1, $2, $3) RETURNING ${COLUMNS}`,
      [data.tn_ma, data.tn_ten, data.tn_mota ?? null]
    );
    return rows[0];
  },

  update: async (id, data) => {
    const { rows } = await db.query(
      `UPDATE ${TABLE} SET tn_ten = $1, tn_mota = $2
        WHERE tn_ma = $3 RETURNING ${COLUMNS}`,
      [data.tn_ten, data.tn_mota ?? null, id]
    );
    return rows[0] || null;
  },

  remove: async (id) => {
    const { rows } = await db.query(
      `DELETE FROM ${TABLE} WHERE tn_ma = $1 RETURNING tn_ma`,
      [id]
    );
    return rows[0] || null;
  },
};

module.exports = TienNghiModel;
