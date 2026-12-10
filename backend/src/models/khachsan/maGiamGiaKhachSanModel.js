// src/models/khachsan/maGiamGiaKhachSanModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');

const TABLE = 'magiamgiakhachsan';
const COLUMNS = `
  mgg_ks_ma, mgg_ks_ten, mgg_ks_mota, mgg_ks_hinhanh, mgg_ks_trangthai,
  mgg_ks_thoigianbatdau, mgg_ks_thoigianketthuc, mgg_ks_soluongbandau,
  mgg_ks_giatritoithieu, mgg_ks_tiengiamtoidamoilan, mgg_ks_phantram,
  mgg_ks_soluongconlai, ks_ma
`;

/**
 * Điều kiện lọc dùng chung cho câu đếm và câu lấy dữ liệu.
 * `valid` = đang bật, còn lượt và chưa hết hạn (khớp cách FE hiển thị).
 */
function buildFilter({ q, status, ksMa }) {
  const params = [ksMa];
  const clauses = ['ks_ma = $1'];

  const keyword = likePattern(q);
  if (keyword) {
    params.push(keyword);
    clauses.push(`(mgg_ks_ten ILIKE $${params.length} OR mgg_ks_ma ILIKE $${params.length})`);
  }

  if (status === 'valid') {
    clauses.push(
      `(mgg_ks_trangthai IS TRUE
        AND COALESCE(mgg_ks_soluongconlai, 0) > 0
        AND (mgg_ks_thoigianketthuc IS NULL OR mgg_ks_thoigianketthuc > NOW()))`
    );
  } else if (status === 'invalid') {
    clauses.push(
      `(mgg_ks_trangthai IS NOT TRUE
        OR COALESCE(mgg_ks_soluongconlai, 0) <= 0
        OR (mgg_ks_thoigianketthuc IS NOT NULL AND mgg_ks_thoigianketthuc <= NOW()))`
    );
  }

  return { params, where: ` WHERE ${clauses.join(' AND ')}` };
}

const MaGiamGiaKhachSanModel = {
  /** Danh sách mã giảm giá của một khách sạn, phân trang phía server (PERF-07). */
  getPage: async ({ limit, offset, q, status, ksMa }) => {
    const { params, where } = buildFilter({ q, status, ksMa });

    const [items, count] = await Promise.all([
      db.query(
        `SELECT ${COLUMNS} FROM ${TABLE}${where}
          ORDER BY mgg_ks_thoigianbatdau DESC NULLS LAST, mgg_ks_ma ASC
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
      db.query(`SELECT COUNT(*)::int AS total FROM ${TABLE}${where}`, params),
    ]);

    return { items: items.rows, total: count.rows[0].total };
  },

  getById: async (id) => {
    const { rows } = await db.query(`SELECT ${COLUMNS} FROM ${TABLE} WHERE mgg_ks_ma = $1`, [id]);
    return rows[0] || null;
  },

  /** Mã giảm giá thuộc khách sạn đang đăng nhập (BE-AUTH-10). */
  findOwned: async (id, ksMa) => {
    const { rows } = await db.query(
      `SELECT ${COLUMNS} FROM ${TABLE} WHERE mgg_ks_ma = $1 AND ks_ma = $2`,
      [id, ksMa]
    );
    return rows[0] || null;
  },

  insert: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO ${TABLE} (
         mgg_ks_ma, mgg_ks_ten, mgg_ks_mota, mgg_ks_hinhanh, mgg_ks_trangthai,
         mgg_ks_thoigianbatdau, mgg_ks_thoigianketthuc, mgg_ks_soluongbandau,
         mgg_ks_giatritoithieu, mgg_ks_tiengiamtoidamoilan, mgg_ks_phantram,
         mgg_ks_soluongconlai, ks_ma
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       RETURNING ${COLUMNS}`,
      [
        data.mgg_ks_ma,
        data.mgg_ks_ten,
        data.mgg_ks_mota ?? null,
        data.mgg_ks_hinhanh ?? null,
        data.mgg_ks_trangthai ?? true,
        data.mgg_ks_thoigianbatdau ?? null,
        data.mgg_ks_thoigianketthuc ?? null,
        data.mgg_ks_soluongbandau ?? null,
        data.mgg_ks_giatritoithieu ?? 0,
        data.mgg_ks_tiengiamtoidamoilan ?? 0,
        data.mgg_ks_phantram ?? 0,
        data.mgg_ks_soluongconlai ?? null,
        data.ks_ma,
      ]
    );
    return rows[0];
  },

  update: async (id, data) => {
    const { rows } = await db.query(
      `UPDATE ${TABLE} SET
         mgg_ks_ten = $1,
         mgg_ks_mota = $2,
         mgg_ks_hinhanh = COALESCE($3, mgg_ks_hinhanh),
         mgg_ks_trangthai = $4,
         mgg_ks_thoigianbatdau = $5,
         mgg_ks_thoigianketthuc = $6,
         mgg_ks_soluongbandau = $7,
         mgg_ks_giatritoithieu = $8,
         mgg_ks_tiengiamtoidamoilan = $9,
         mgg_ks_phantram = $10,
         mgg_ks_soluongconlai = $11
       WHERE mgg_ks_ma = $12
       RETURNING ${COLUMNS}`,
      [
        data.mgg_ks_ten,
        data.mgg_ks_mota ?? null,
        data.mgg_ks_hinhanh ?? null,
        data.mgg_ks_trangthai ?? true,
        data.mgg_ks_thoigianbatdau ?? null,
        data.mgg_ks_thoigianketthuc ?? null,
        data.mgg_ks_soluongbandau ?? null,
        data.mgg_ks_giatritoithieu ?? 0,
        data.mgg_ks_tiengiamtoidamoilan ?? 0,
        data.mgg_ks_phantram ?? 0,
        data.mgg_ks_soluongconlai ?? null,
        id,
      ]
    );
    return rows[0] || null;
  },

  remove: async (id) => {
    const { rows } = await db.query(
      `DELETE FROM ${TABLE} WHERE mgg_ks_ma = $1 RETURNING mgg_ks_ma, mgg_ks_hinhanh`,
      [id]
    );
    return rows[0] || null;
  },
};

module.exports = MaGiamGiaKhachSanModel;
