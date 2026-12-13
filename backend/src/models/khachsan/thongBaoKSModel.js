// src/models/khachsan/thongBaoKSModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');

const BASE_COLUMNS = `
  t.tba_ma, t.tba_tieude, t.tba_noidung, t.tba_thoidiem,
  k.tbaks_ma, k.tbaks_daxem, k.tbaks_thoidiemxem,
  s.stmdtl_ten AS ten_san,
  (SELECT COUNT(*)::int FROM thongbao_admin_hinhanh h WHERE h.tba_ma = t.tba_ma) AS so_hinh,
  (SELECT COUNT(*)::int FROM thongbao_admin_tepdinhkem f WHERE f.tba_ma = t.tba_ma) AS so_tep,
  (SELECT h.tbah_link FROM thongbao_admin_hinhanh h
    WHERE h.tba_ma = t.tba_ma
    ORDER BY h.tbah_sothutu ASC NULLS LAST, h.tbah_ma ASC LIMIT 1) AS anh_dai_dien
`;

/** Câu FROM dùng chung cho danh sách và chi tiết (đã giới hạn theo ks_ma). */
const BASE_FROM = `
  FROM thongbao_admin_ks k
  JOIN thongbao_admin t ON t.tba_ma = k.tba_ma
  LEFT JOIN santhuongmaidientudulich s ON s.stmdtl_ma = t.stmdtl_ma
`;

function buildFilter(ksMa, { q, trangThai }) {
  const params = [ksMa];
  const clauses = ['k.ks_ma = $1'];

  const keyword = likePattern(q);
  if (keyword) {
    params.push(keyword);
    clauses.push(`(t.tba_tieude ILIKE $${params.length} OR t.tba_noidung ILIKE $${params.length})`);
  }

  if (trangThai === 'read') clauses.push('k.tbaks_daxem = true');
  if (trangThai === 'unread') clauses.push('k.tbaks_daxem = false');

  return { params, where: ` WHERE ${clauses.join(' AND ')}` };
}

const ThongBaoKSModel = {
  /** Hộp thư của một khách sạn, phân trang phía server (FE-PAG-01). */
  getPageForHotel: async (ksMa, { limit, offset, q, trangThai }) => {
    const { params, where } = buildFilter(ksMa, { q, trangThai });

    const [items, count] = await Promise.all([
      db.query(
        `SELECT ${BASE_COLUMNS}${BASE_FROM}${where}
          ORDER BY t.tba_thoidiem DESC, t.tba_ma DESC
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
      db.query(`SELECT COUNT(*)::int AS total ${BASE_FROM}${where}`, params),
    ]);

    return { items: items.rows, total: count.rows[0].total };
  },

  /** Một thông báo trong hộp thư của khách sạn (không lộ thông báo của KS khác). */
  getDetail: async (ksMa, tbaMa) => {
    const { rows } = await db.query(
      `SELECT ${BASE_COLUMNS}${BASE_FROM}
        WHERE k.ks_ma = $1 AND k.tba_ma = $2`,
      [ksMa, tbaMa]
    );
    return rows[0] || null;
  },

  /** Đánh dấu đã đọc; giữ nguyên thời điểm xem lần đầu nếu đã đọc. */
  markRead: async (ksMa, tbaMa) => {
    const { rows } = await db.query(
      `UPDATE thongbao_admin_ks
          SET tbaks_daxem = true,
              tbaks_thoidiemxem = COALESCE(tbaks_thoidiemxem, now())
        WHERE ks_ma = $1 AND tba_ma = $2
        RETURNING tbaks_ma, tbaks_daxem, tbaks_thoidiemxem`,
      [ksMa, tbaMa]
    );
    return rows[0] || null;
  },

  markAllRead: async (ksMa) => {
    const { rows } = await db.query(
      `UPDATE thongbao_admin_ks
          SET tbaks_daxem = true,
              tbaks_thoidiemxem = COALESCE(tbaks_thoidiemxem, now())
        WHERE ks_ma = $1 AND tbaks_daxem = false
        RETURNING tbaks_ma`,
      [ksMa]
    );
    return rows.length;
  },

  countUnread: async (ksMa) => {
    const { rows } = await db.query(
      `SELECT COUNT(*)::int AS total
         FROM thongbao_admin_ks
        WHERE ks_ma = $1 AND tbaks_daxem = false`,
      [ksMa]
    );
    return rows[0].total;
  },
};

module.exports = ThongBaoKSModel;
