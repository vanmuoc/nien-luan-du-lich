// src/models/khachsan/dichVuKSModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');

const TABLE = 'dichvuks';

// Cột nghiệp vụ; 4 cột thống kê do hệ thống cập nhật, không nhận từ client.
const BASE_COLUMNS = `v.dvks_ma, v.dvks_ten, v.dvks_mota,
  v.dvks_khunggiobatdauphucvu, v.dvks_khunggiothoiphucvu,
  v.dvks_danhgia, v.dvks_luotxem, v.dvks_luotthich, v.dvks_luotmua,
  v.dvks_soluotphucphutoidatrongngay, v.ndv_ma, v.dmdvks_ma, v.ldvdl_ma`;

// Kèm tên tra cứu + danh sách khu phục vụ (bảng nối dichvuks_khu) + ảnh chính.
const SELECT_COLUMNS = `${BASE_COLUMNS},
  d.dmdvks_ten, d.dmdvks_icon, n.ndv_ten, l.ldvks_ten,
  COALESCE(k.khu_ten, '') AS khu_ten,
  COALESCE(k.khu_ma_list, '{}') AS khu_ma_list,
  COALESCE(ha.dvksha_link, '') AS anh_chinh`;

const JOINS = `
  FROM dichvuks v
  LEFT JOIN danhmucdichvuks d ON d.dmdvks_ma = v.dmdvks_ma
  LEFT JOIN nganhdichvu n ON n.ndv_ma = v.ndv_ma
  LEFT JOIN loaidichvuks l ON l.ldvks_ma = v.ldvdl_ma
  LEFT JOIN LATERAL (
    SELECT string_agg(ku.khu_ten, ', ' ORDER BY ku.khu_ma) AS khu_ten,
           array_agg(ku.khu_ma ORDER BY ku.khu_ma) AS khu_ma_list
      FROM dichvuks_khu dk
      JOIN khu ku ON ku.khu_ma = dk.khu_ma
     WHERE dk.dvks_ma = v.dvks_ma
  ) k ON TRUE
  LEFT JOIN LATERAL (
    SELECT h.dvksha_link
      FROM dichvuks_hinhanh h
     WHERE h.dvks_ma = v.dvks_ma
     ORDER BY h.dvksha_anhchinh DESC NULLS LAST,
              h.dvksha_sothutu ASC NULLS LAST,
              h.dvksha_ma ASC
     LIMIT 1
  ) ha ON TRUE`;

// Dịch vụ thuộc khách sạn thông qua khu phục vụ (BE-AUTH-10).
const OWNED = `EXISTS (
  SELECT 1 FROM dichvuks_khu dk
  JOIN khu ku ON ku.khu_ma = dk.khu_ma
  WHERE dk.dvks_ma = v.dvks_ma AND ku.ks_ma = $1
)`;

/** Điều kiện lọc dùng chung cho danh sách + đếm tổng. */
function buildWhere({ q, khuMa, dmdvksMa, chuaPhanLoai }) {
  const params = [];
  const conditions = [OWNED];
  const keyword = likePattern(q);
  if (keyword) {
    params.push(keyword);
    conditions.push(
      `(v.dvks_ten ILIKE $${params.length + 1} OR v.dvks_ma ILIKE $${params.length + 1})`
    );
  }
  if (khuMa) {
    params.push(khuMa);
    conditions.push(`EXISTS (
      SELECT 1 FROM dichvuks_khu f
      WHERE f.dvks_ma = v.dvks_ma AND f.khu_ma = $${params.length + 1}
    )`);
  }
  if (dmdvksMa) {
    params.push(dmdvksMa);
    conditions.push(`v.dmdvks_ma = $${params.length + 1}`);
  } else if (chuaPhanLoai) {
    // Danh mục bị xoá ⇒ FK SET NULL; nhóm "Chưa phân loại" gom các dịch vụ này.
    conditions.push('v.dmdvks_ma IS NULL');
  }
  return { params, where: `WHERE ${conditions.join(' AND ')}` };
}

/**
 * Dịch vụ của khách sạn. Chỉ SQL + map row (BE-MD-01).
 */
const DichVuKSModel = {
  /** Danh sách phân trang phía server (PERF-07, FE-PAG-01). */
  getPage: async ({ ksMa, limit, offset, q, khuMa, dmdvksMa, chuaPhanLoai }) => {
    const { params, where } = buildWhere({ q, khuMa, dmdvksMa, chuaPhanLoai });

    const [items, count] = await Promise.all([
      db.query(
        `SELECT ${SELECT_COLUMNS} ${JOINS} ${where}
          ORDER BY v.dvks_ma ASC
          LIMIT $${params.length + 2} OFFSET $${params.length + 3}`,
        [ksMa, ...params, limit, offset]
      ),
      db.query(`SELECT COUNT(*)::int AS total ${JOINS} ${where}`, [ksMa, ...params]),
    ]);

    return { items: items.rows, total: count.rows[0].total };
  },

  /** Một dịch vụ thuộc khách sạn đang đăng nhập (BE-AUTH-10). */
  findOwned: async (id, ksMa) => {
    const { rows } = await db.query(
      `SELECT ${SELECT_COLUMNS} ${JOINS} WHERE v.dvks_ma = $2 AND ${OWNED}`,
      [ksMa, id]
    );
    return rows[0] || null;
  },

  insert: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO ${TABLE}
        (dvks_ma, dvks_ten, dvks_mota, dvks_khunggiobatdauphucvu,
         dvks_khunggiothoiphucvu, dvks_soluotphucphutoidatrongngay,
         ndv_ma, dmdvks_ma, ldvdl_ma)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING dvks_ma`,
      [
        data.dvks_ma,
        data.dvks_ten,
        data.dvks_mota ?? null,
        data.dvks_khunggiobatdauphucvu ?? null,
        data.dvks_khunggiothoiphucvu ?? null,
        data.dvks_soluotphucphutoidatrongngay ?? 0,
        data.ndv_ma,
        data.dmdvks_ma,
        data.ldvdl_ma ?? null,
      ]
    );
    return rows[0];
  },

  update: async (id, data, client = db) => {
    await client.query(
      `UPDATE ${TABLE}
          SET dvks_ten = $1,
              dvks_mota = $2,
              dvks_khunggiobatdauphucvu = $3,
              dvks_khunggiothoiphucvu = $4,
              dvks_soluotphucphutoidatrongngay = $5,
              ndv_ma = $6,
              dmdvks_ma = $7,
              ldvdl_ma = $8
        WHERE dvks_ma = $9`,
      [
        data.dvks_ten,
        data.dvks_mota ?? null,
        data.dvks_khunggiobatdauphucvu ?? null,
        data.dvks_khunggiothoiphucvu ?? null,
        data.dvks_soluotphucphutoidatrongngay ?? 0,
        data.ndv_ma,
        data.dmdvks_ma,
        data.ldvdl_ma ?? null,
        id,
      ]
    );
  },

  remove: async (id, client = db) => {
    const { rows } = await client.query(
      `DELETE FROM ${TABLE} WHERE dvks_ma = $1 RETURNING dvks_ma`,
      [id]
    );
    return rows[0] || null;
  },

  /** Thay toàn bộ liên kết khu của một dịch vụ (bảng nối n-n). */
  replaceKhu: async (dvksMa, khuMaList, client = db) => {
    await client.query('DELETE FROM dichvuks_khu WHERE dvks_ma = $1', [dvksMa]);
    if (!khuMaList.length) return;
    await client.query(
      `INSERT INTO dichvuks_khu (dvks_ma, khu_ma)
       SELECT $1, unnest($2::varchar[])`,
      [dvksMa, khuMaList]
    );
  },
};

module.exports = DichVuKSModel;
