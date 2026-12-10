// src/models/san/maGiamGiaSanModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');

const TABLE = 'magiamgiasan';
const COLUMNS = `
  mgg_san_ma, mgg_san_ten, mgg_san_mota, mgg_san_hinhanh, mgg_san_trangthai,
  mgg_san_thoidiembatdau, mgg_san_thoidiemketthuc, mgg_san_giatridontoithieu,
  mgg_san_soluongconlai, mgg_san_soluongbandau, mgg_san_phantramgiam,
  mgg_san_sotiengiamtoidamoilan, stmdtl_ma
`;

/**
 * Điều kiện lọc dùng chung cho câu đếm và câu lấy dữ liệu.
 * `valid` = đang bật, còn lượt và chưa hết hạn (khớp cách FE hiển thị).
 */
function buildFilter({ q, status }) {
  const params = [];
  const clauses = [];

  const keyword = likePattern(q);
  if (keyword) {
    params.push(keyword);
    clauses.push(`(mgg_san_ten ILIKE $${params.length} OR mgg_san_ma ILIKE $${params.length})`);
  }

  if (status === 'valid') {
    clauses.push(
      `(mgg_san_trangthai IS TRUE
        AND COALESCE(mgg_san_soluongconlai, 0) > 0
        AND (mgg_san_thoidiemketthuc IS NULL OR mgg_san_thoidiemketthuc > NOW()))`
    );
  } else if (status === 'invalid') {
    clauses.push(
      `(mgg_san_trangthai IS NOT TRUE
        OR COALESCE(mgg_san_soluongconlai, 0) <= 0
        OR (mgg_san_thoidiemketthuc IS NOT NULL AND mgg_san_thoidiemketthuc <= NOW()))`
    );
  }

  return {
    params,
    where: clauses.length ? ` WHERE ${clauses.join(' AND ')}` : '',
  };
}

const MaGiamGiaSanModel = {
  /** Danh sách phân trang phía server (PERF-07, FE-PAG-01). */
  getPage: async ({ limit, offset, q, status }) => {
    const { params, where } = buildFilter({ q, status });

    const [items, count] = await Promise.all([
      db.query(
        `SELECT ${COLUMNS} FROM ${TABLE}${where}
          ORDER BY mgg_san_thoidiembatdau DESC NULLS LAST, mgg_san_ma ASC
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
      db.query(`SELECT COUNT(*)::int AS total FROM ${TABLE}${where}`, params),
    ]);

    return { items: items.rows, total: count.rows[0].total };
  },

  getById: async (id) => {
    const { rows } = await db.query(`SELECT ${COLUMNS} FROM ${TABLE} WHERE mgg_san_ma = $1`, [id]);
    return rows[0] || null;
  },

  insert: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO ${TABLE} (
         mgg_san_ma, mgg_san_ten, mgg_san_mota, mgg_san_hinhanh, mgg_san_trangthai,
         mgg_san_thoidiembatdau, mgg_san_thoidiemketthuc, mgg_san_giatridontoithieu,
         mgg_san_soluongconlai, mgg_san_soluongbandau, mgg_san_phantramgiam,
         mgg_san_sotiengiamtoidamoilan, stmdtl_ma
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       RETURNING ${COLUMNS}`,
      [
        data.mgg_san_ma,
        data.mgg_san_ten,
        data.mgg_san_mota ?? null,
        data.mgg_san_hinhanh ?? null,
        data.mgg_san_trangthai ?? true,
        data.mgg_san_thoidiembatdau ?? null,
        data.mgg_san_thoidiemketthuc ?? null,
        data.mgg_san_giatridontoithieu ?? 0,
        data.mgg_san_soluongconlai ?? 0,
        data.mgg_san_soluongbandau ?? 0,
        data.mgg_san_phantramgiam ?? 0,
        data.mgg_san_sotiengiamtoidamoilan ?? 0,
        data.stmdtl_ma,
      ]
    );
    return rows[0];
  },

  update: async (id, data) => {
    const { rows } = await db.query(
      `UPDATE ${TABLE} SET
         mgg_san_ten = $1,
         mgg_san_mota = $2,
         mgg_san_hinhanh = COALESCE($3, mgg_san_hinhanh),
         mgg_san_trangthai = $4,
         mgg_san_thoidiembatdau = $5,
         mgg_san_thoidiemketthuc = $6,
         mgg_san_giatridontoithieu = $7,
         mgg_san_soluongconlai = $8,
         mgg_san_soluongbandau = $9,
         mgg_san_phantramgiam = $10,
         mgg_san_sotiengiamtoidamoilan = $11
       WHERE mgg_san_ma = $12
       RETURNING ${COLUMNS}`,
      [
        data.mgg_san_ten,
        data.mgg_san_mota ?? null,
        data.mgg_san_hinhanh ?? null,
        data.mgg_san_trangthai ?? true,
        data.mgg_san_thoidiembatdau ?? null,
        data.mgg_san_thoidiemketthuc ?? null,
        data.mgg_san_giatridontoithieu ?? 0,
        data.mgg_san_soluongconlai ?? 0,
        data.mgg_san_soluongbandau ?? 0,
        data.mgg_san_phantramgiam ?? 0,
        data.mgg_san_sotiengiamtoidamoilan ?? 0,
        id,
      ]
    );
    return rows[0] || null;
  },

  remove: async (id) => {
    const { rows } = await db.query(
      `DELETE FROM ${TABLE} WHERE mgg_san_ma = $1 RETURNING mgg_san_ma, mgg_san_hinhanh`,
      [id]
    );
    return rows[0] || null;
  },
};

module.exports = MaGiamGiaSanModel;
