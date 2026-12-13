// src/models/san/thongBaoAdminModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');

const TABLE = 'thongbao_admin';
const COLUMNS = 'tba_ma, tba_tieude, tba_noidung, tba_thoidiem, stmdtl_ma';
const PAGE_COLUMNS = `
  t.tba_ma, t.tba_tieude, t.tba_noidung, t.tba_thoidiem, t.stmdtl_ma,
  (SELECT COUNT(*)::int FROM thongbao_admin_ks k WHERE k.tba_ma = t.tba_ma) AS so_khach_san,
  (SELECT COUNT(*)::int FROM thongbao_admin_ks k
    WHERE k.tba_ma = t.tba_ma AND k.tbaks_daxem) AS so_da_xem,
  (SELECT COUNT(*)::int FROM thongbao_admin_hinhanh h WHERE h.tba_ma = t.tba_ma) AS so_hinh,
  (SELECT COUNT(*)::int FROM thongbao_admin_tepdinhkem f WHERE f.tba_ma = t.tba_ma) AS so_tep,
  (SELECT h.tbah_link FROM thongbao_admin_hinhanh h
    WHERE h.tba_ma = t.tba_ma
    ORDER BY h.tbah_sothutu ASC NULLS LAST, h.tbah_ma ASC LIMIT 1) AS anh_dai_dien
`;

/** Điều kiện tìm kiếm dùng chung cho câu đếm và câu lấy dữ liệu. */
function buildFilter({ q }) {
  const keyword = likePattern(q);
  if (!keyword) return { params: [], where: '' };
  return {
    params: [keyword],
    where: ' WHERE (t.tba_tieude ILIKE $1 OR t.tba_noidung ILIKE $1 OR t.tba_ma ILIKE $1)',
  };
}

const ThongBaoAdminModel = {
  /** Danh sách phiếu đã gửi, kèm số khách sạn nhận và số đã xem. */
  getPage: async ({ limit, offset, q }) => {
    const { params, where } = buildFilter({ q });

    const [items, count] = await Promise.all([
      db.query(
        `SELECT ${PAGE_COLUMNS}
           FROM ${TABLE} t${where}
          ORDER BY t.tba_thoidiem DESC, t.tba_ma DESC
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
      db.query(`SELECT COUNT(*)::int AS total FROM ${TABLE} t${where}`, params),
    ]);

    return { items: items.rows, total: count.rows[0].total };
  },

  getById: async (id, client = db) => {
    const { rows } = await client.query(`SELECT ${COLUMNS} FROM ${TABLE} WHERE tba_ma = $1`, [id]);
    return rows[0] || null;
  },

  /** Khách sạn đã nhận phiếu này (kèm trạng thái đã đọc). */
  getRecipients: async (tbaMa, client = db) => {
    const { rows } = await client.query(
      `SELECT k.tbaks_ma, k.ks_ma, k.tbaks_daxem, k.tbaks_thoidiemxem,
              s.ks_ten, s.ks_email
         FROM thongbao_admin_ks k
         JOIN khachsan s ON s.ks_ma = k.ks_ma
        WHERE k.tba_ma = $1
        ORDER BY s.ks_ten ASC, k.ks_ma ASC`,
      [tbaMa]
    );
    return rows;
  },

  getImages: async (tbaMa, client = db) => {
    const { rows } = await client.query(
      `SELECT tbah_ma, tbah_link, tbah_mota, tbah_sothutu, tba_ma
         FROM thongbao_admin_hinhanh
        WHERE tba_ma = $1
        ORDER BY tbah_sothutu ASC NULLS LAST, tbah_ma ASC`,
      [tbaMa]
    );
    return rows;
  },

  getFiles: async (tbaMa, client = db) => {
    const { rows } = await client.query(
      `SELECT tbat_ma, tbat_ten, tbat_link, tbat_mime, tbat_kichthuoc, tbat_thoidiem, tba_ma
         FROM thongbao_admin_tepdinhkem
        WHERE tba_ma = $1
        ORDER BY tbat_thoidiem ASC, tbat_ma ASC`,
      [tbaMa]
    );
    return rows;
  },

  /** Mã các khách sạn có thật trong DB (kiểm tra trước khi ghi). */
  findExistingHotelIds: async (ksMas) => {
    const { rows } = await db.query(
      'SELECT ks_ma FROM khachsan WHERE ks_ma = ANY($1::varchar[])',
      [ksMas]
    );
    return rows.map((row) => row.ks_ma);
  },

  insert: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO ${TABLE} (tba_ma, tba_tieude, tba_noidung, stmdtl_ma)
       VALUES ($1, $2, $3, $4)
       RETURNING ${COLUMNS}`,
      [data.tba_ma, data.tba_tieude, data.tba_noidung, data.stmdtl_ma]
    );
    return rows[0];
  },

  insertRecipient: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO thongbao_admin_ks (tbaks_ma, tba_ma, ks_ma)
       VALUES ($1, $2, $3)
       RETURNING tbaks_ma, tba_ma, ks_ma, tbaks_daxem, tbaks_thoidiemxem`,
      [data.tbaks_ma, data.tba_ma, data.ks_ma]
    );
    return rows[0];
  },

  insertImage: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO thongbao_admin_hinhanh (tbah_ma, tbah_link, tbah_mota, tbah_sothutu, tba_ma)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING tbah_ma, tbah_link, tbah_mota, tbah_sothutu, tba_ma`,
      [data.tbah_ma, data.tbah_link, data.tbah_mota ?? null, data.tbah_sothutu, data.tba_ma]
    );
    return rows[0];
  },

  insertFile: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO thongbao_admin_tepdinhkem
         (tbat_ma, tbat_ten, tbat_link, tbat_mime, tbat_kichthuoc, tba_ma)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING tbat_ma, tbat_ten, tbat_link, tbat_mime, tbat_kichthuoc, tbat_thoidiem, tba_ma`,
      [
        data.tbat_ma,
        data.tbat_ten,
        data.tbat_link,
        data.tbat_mime ?? null,
        data.tbat_kichthuoc ?? null,
        data.tba_ma,
      ]
    );
    return rows[0];
  },

  remove: async (id, client = db) => {
    const { rows } = await client.query(
      `DELETE FROM ${TABLE} WHERE tba_ma = $1 RETURNING tba_ma`,
      [id]
    );
    return rows[0] || null;
  },
};

module.exports = ThongBaoAdminModel;
