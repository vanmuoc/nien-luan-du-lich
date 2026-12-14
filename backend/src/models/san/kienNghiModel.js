// src/models/san/kienNghiModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');

/**
 * Model dùng chung cho hai actor của module kiến nghị
 * (`UC-KS-KIENNGHI-01` và `UC-ADM-KIENNGHI-01`): chỉ chứa SQL, không nghiệp vụ.
 */

const TICKET_COLUMNS = `
  k.kn_ma, k.kn_tieude, k.kn_thoidiem, k.kn_capnhat,
  k.kn_lanxem_ks, k.kn_lanxem_admin,
  k.ttkn_ma, tt.ttkn_ten, k.ks_ma, ks.ks_ten
`;

const TICKET_FROM = `
  FROM kiennghi k
  JOIN trang_thai_kien_nghi tt ON tt.ttkn_ma = k.ttkn_ma
  JOIN khachsan ks ON ks.ks_ma = k.ks_ma
`;

const LIST_FROM = `
  ${TICKET_FROM}
  LEFT JOIN LATERAL (
    SELECT td.kntd_noidung, td.kntd_nguoigui, td.kntd_thoidiem
      FROM kiennghi_traodoi td
     WHERE td.kn_ma = k.kn_ma
     ORDER BY td.kntd_thoidiem DESC, td.kntd_ma DESC
     LIMIT 1
  ) cuoi ON TRUE
`;

/** Phiếu có tin của bên kia mới hơn mốc đã xem gần nhất của actor. */
function unreadExpression(doiPhuong, cotLanXem) {
  return `EXISTS (
    SELECT 1 FROM kiennghi_traodoi td
     WHERE td.kn_ma = k.kn_ma
       AND td.kntd_nguoigui = '${doiPhuong}'
       AND (${cotLanXem} IS NULL OR td.kntd_thoidiem > ${cotLanXem})
  )`;
}

function listColumns(doiPhuong, cotLanXem) {
  return `
    ${TICKET_COLUMNS},
    (SELECT COUNT(*)::int FROM kiennghi_traodoi td WHERE td.kn_ma = k.kn_ma) AS so_tin,
    (SELECT COUNT(*)::int FROM kiennghi_hinhanh h
       JOIN kiennghi_traodoi td ON td.kntd_ma = h.kntd_ma
      WHERE td.kn_ma = k.kn_ma) AS so_hinh,
    (SELECT COUNT(*)::int FROM kiennghi_tepdinhkem f
       JOIN kiennghi_traodoi td ON td.kntd_ma = f.kntd_ma
      WHERE td.kn_ma = k.kn_ma) AS so_tep,
    cuoi.kntd_noidung AS tin_cuoi_noidung,
    cuoi.kntd_nguoigui AS tin_cuoi_nguoigui,
    cuoi.kntd_thoidiem AS tin_cuoi_thoidiem,
    ${unreadExpression(doiPhuong, cotLanXem)} AS co_tin_moi
  `;
}

const HOTEL_VIEW = { doiPhuong: 'admin', cotLanXem: 'k.kn_lanxem_ks' };
const ADMIN_VIEW = { doiPhuong: 'khachsan', cotLanXem: 'k.kn_lanxem_admin' };

/** Điều kiện dùng chung cho câu đếm và câu lấy dữ liệu. */
function buildFilter({ q, trangThai, ksMa }, baseParams = [], baseClauses = []) {
  const params = [...baseParams];
  const clauses = [...baseClauses];

  if (ksMa) {
    params.push(ksMa);
    clauses.push(`k.ks_ma = $${params.length}`);
  }

  if (trangThai && trangThai !== 'all') {
    params.push(trangThai);
    clauses.push(`k.ttkn_ma = $${params.length}`);
  }

  const keyword = likePattern(q);
  if (keyword) {
    params.push(keyword);
    const p = `$${params.length}`;
    clauses.push(`(
      k.kn_ma ILIKE ${p}
      OR k.kn_tieude ILIKE ${p}
      OR ks.ks_ten ILIKE ${p}
      OR EXISTS (
        SELECT 1 FROM kiennghi_traodoi td
         WHERE td.kn_ma = k.kn_ma AND td.kntd_noidung ILIKE ${p}
      )
    )`);
  }

  return { params, where: clauses.length ? ` WHERE ${clauses.join(' AND ')}` : '' };
}

/** Truy vấn danh sách phân trang dùng chung, khác nhau ở phạm vi khách sạn. */
async function queryPage(query, view, scopeHotelMa = null) {
  const columns = listColumns(view.doiPhuong, view.cotLanXem);
  const { params, where } = buildFilter(
    query,
    scopeHotelMa ? [scopeHotelMa] : [],
    scopeHotelMa ? ['k.ks_ma = $1'] : []
  );

  const [items, count] = await Promise.all([
    db.query(
      `SELECT ${columns}${LIST_FROM}${where}
        ORDER BY k.kn_capnhat DESC, k.kn_ma DESC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, query.limit, query.offset]
    ),
    db.query(`SELECT COUNT(*)::int AS total ${LIST_FROM}${where}`, params),
  ]);

  return { items: items.rows, total: count.rows[0].total };
}

const KienNghiModel = {
  /** Danh sách phiếu của một khách sạn (phân trang phía server). */
  getPageForHotel: (ksMa, query) => queryPage(query, HOTEL_VIEW, ksMa),

  /** Danh sách toàn bộ phiếu cho quản trị sàn. */
  getPageForAdmin: (query) => queryPage(query, ADMIN_VIEW),

  getTicket: async (knMa, ksMa = null) => {
    const params = [knMa];
    let where = 'k.kn_ma = $1';
    if (ksMa) {
      params.push(ksMa);
      where += ' AND k.ks_ma = $2';
    }
    const { rows } = await db.query(
      `SELECT ${TICKET_COLUMNS}
         ${TICKET_FROM} WHERE ${where}`,
      params
    );
    return rows[0] || null;
  },

  /** Khóa phiếu trong transaction (kèm số tin) để tránh ghi đè đồng thời. */
  getTicketForUpdate: async (client, knMa, ksMa = null) => {
    const params = [knMa];
    let where = 'k.kn_ma = $1';
    if (ksMa) {
      params.push(ksMa);
      where += ' AND k.ks_ma = $2';
    }
    const { rows } = await client.query(
      `SELECT ${TICKET_COLUMNS},
              (SELECT COUNT(*)::int FROM kiennghi_traodoi td WHERE td.kn_ma = k.kn_ma) AS so_tin
         ${TICKET_FROM} WHERE ${where}
         FOR UPDATE OF k`,
      params
    );
    return rows[0] || null;
  },

  getThread: async (knMa) => {
    const { rows } = await db.query(
      `SELECT td.kntd_ma, td.kntd_noidung, td.kntd_thoidiem, td.kntd_nguoigui,
              td.kn_ma, td.ks_ma, td.stmdtl_ma,
              COALESCE(ks.ks_ten, sm.stmdtl_ten) AS nguoi_gui_ten
         FROM kiennghi_traodoi td
         LEFT JOIN khachsan ks ON ks.ks_ma = td.ks_ma
         LEFT JOIN santhuongmaidientudulich sm ON sm.stmdtl_ma = td.stmdtl_ma
        WHERE td.kn_ma = $1
        ORDER BY td.kntd_thoidiem ASC, td.kntd_ma ASC`,
      [knMa]
    );
    return rows;
  },

  getImagesForTicket: async (knMa) => {
    const { rows } = await db.query(
      `SELECT h.knh_ma, h.knh_link, h.knh_mota, h.knh_sothutu, h.kntd_ma
         FROM kiennghi_hinhanh h
         JOIN kiennghi_traodoi td ON td.kntd_ma = h.kntd_ma
        WHERE td.kn_ma = $1
        ORDER BY h.knh_sothutu ASC NULLS LAST, h.knh_ma ASC`,
      [knMa]
    );
    return rows;
  },

  getFilesForTicket: async (knMa) => {
    const { rows } = await db.query(
      `SELECT f.knt_ma, f.knt_ten, f.knt_link, f.knt_mime, f.knt_kichthuoc,
              f.knt_thoidiem, f.kntd_ma
         FROM kiennghi_tepdinhkem f
         JOIN kiennghi_traodoi td ON td.kntd_ma = f.kntd_ma
        WHERE td.kn_ma = $1
        ORDER BY f.knt_thoidiem ASC, f.knt_ma ASC`,
      [knMa]
    );
    return rows;
  },

  getFirstMessage: async (client, knMa) => {
    const { rows } = await client.query(
      `SELECT kntd_ma, kntd_noidung
         FROM kiennghi_traodoi
        WHERE kn_ma = $1
        ORDER BY kntd_thoidiem ASC, kntd_ma ASC
        LIMIT 1`,
      [knMa]
    );
    return rows[0] || null;
  },

  markSeenByHotel: async (knMa) => {
    await db.query('UPDATE kiennghi SET kn_lanxem_ks = now() WHERE kn_ma = $1', [knMa]);
  },

  markSeenByAdmin: async (knMa) => {
    await db.query('UPDATE kiennghi SET kn_lanxem_admin = now() WHERE kn_ma = $1', [knMa]);
  },

  countUnreadForHotel: async (ksMa) => {
    const { rows } = await db.query(
      `SELECT COUNT(*)::int AS total
         FROM kiennghi k
        WHERE k.ks_ma = $1
          AND ${unreadExpression(HOTEL_VIEW.doiPhuong, HOTEL_VIEW.cotLanXem)}`,
      [ksMa]
    );
    return rows[0].total;
  },

  countUnreadForAdmin: async () => {
    const { rows } = await db.query(
      `SELECT COUNT(*)::int AS total
         FROM kiennghi k
        WHERE ${unreadExpression(ADMIN_VIEW.doiPhuong, ADMIN_VIEW.cotLanXem)}`
    );
    return rows[0].total;
  },

  insertTicket: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO kiennghi (kn_ma, kn_tieude, ttkn_ma, ks_ma)
       VALUES ($1, $2, $3, $4)
       RETURNING kn_ma, kn_tieude, kn_thoidiem, kn_capnhat, ttkn_ma, ks_ma`,
      [data.kn_ma, data.kn_tieude, data.ttkn_ma, data.ks_ma]
    );
    return rows[0];
  },

  insertMessage: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO kiennghi_traodoi
         (kntd_ma, kntd_noidung, kntd_nguoigui, kn_ma, ks_ma, stmdtl_ma)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING kntd_ma, kntd_noidung, kntd_thoidiem, kntd_nguoigui,
                 kn_ma, ks_ma, stmdtl_ma`,
      [
        data.kntd_ma,
        data.kntd_noidung,
        data.kntd_nguoigui,
        data.kn_ma,
        data.ks_ma ?? null,
        data.stmdtl_ma ?? null,
      ]
    );
    return rows[0];
  },

  insertImage: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO kiennghi_hinhanh (knh_ma, knh_link, knh_mota, knh_sothutu, kntd_ma)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING knh_ma, knh_link, knh_mota, knh_sothutu, kntd_ma`,
      [data.knh_ma, data.knh_link, data.knh_mota ?? null, data.knh_sothutu, data.kntd_ma]
    );
    return rows[0];
  },

  insertFile: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO kiennghi_tepdinhkem
         (knt_ma, knt_ten, knt_link, knt_mime, knt_kichthuoc, kntd_ma)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING knt_ma, knt_ten, knt_link, knt_mime, knt_kichthuoc,
                 knt_thoidiem, kntd_ma`,
      [
        data.knt_ma,
        data.knt_ten,
        data.knt_link,
        data.knt_mime ?? null,
        data.knt_kichthuoc ?? null,
        data.kntd_ma,
      ]
    );
    return rows[0];
  },

  updateTitle: async (knMa, tieuDe, client = db) => {
    await client.query(
      'UPDATE kiennghi SET kn_tieude = $2, kn_capnhat = now() WHERE kn_ma = $1',
      [knMa, tieuDe]
    );
  },

  updateMessageContent: async (kntdMa, noiDung, client = db) => {
    await client.query('UPDATE kiennghi_traodoi SET kntd_noidung = $2 WHERE kntd_ma = $1', [
      kntdMa,
      noiDung,
    ]);
  },

  /** Đổi trạng thái và cập nhật mốc sắp xếp danh sách. */
  setStatus: async (knMa, ttknMa, client = db) => {
    const { rows } = await client.query(
      `UPDATE kiennghi
          SET ttkn_ma = $2, kn_capnhat = now()
        WHERE kn_ma = $1
        RETURNING kn_ma, ttkn_ma, kn_capnhat`,
      [knMa, ttknMa]
    );
    return rows[0] || null;
  },

  getAttachmentLinks: async (knMa) => {
    const [images, files] = await Promise.all([
      db.query(
        `SELECT h.knh_link
           FROM kiennghi_hinhanh h
           JOIN kiennghi_traodoi td ON td.kntd_ma = h.kntd_ma
          WHERE td.kn_ma = $1`,
        [knMa]
      ),
      db.query(
        `SELECT f.knt_link
           FROM kiennghi_tepdinhkem f
           JOIN kiennghi_traodoi td ON td.kntd_ma = f.kntd_ma
          WHERE td.kn_ma = $1`,
        [knMa]
      ),
    ]);
    return {
      images: images.rows.map((row) => row.knh_link),
      files: files.rows.map((row) => row.knt_link),
    };
  },

  /** Xóa ảnh/tệp của mọi tin trong phiếu (dùng khi sửa để thay bộ tệp). */
  clearAttachments: async (knMa, client = db) => {
    await client.query(
      `DELETE FROM kiennghi_hinhanh
        WHERE kntd_ma IN (SELECT kntd_ma FROM kiennghi_traodoi WHERE kn_ma = $1)`,
      [knMa]
    );
    await client.query(
      `DELETE FROM kiennghi_tepdinhkem
        WHERE kntd_ma IN (SELECT kntd_ma FROM kiennghi_traodoi WHERE kn_ma = $1)`,
      [knMa]
    );
  },

  removeTicket: async (knMa, client = db) => {
    const { rows } = await client.query(
      'DELETE FROM kiennghi WHERE kn_ma = $1 RETURNING kn_ma',
      [knMa]
    );
    return rows[0] || null;
  },
};

module.exports = KienNghiModel;
