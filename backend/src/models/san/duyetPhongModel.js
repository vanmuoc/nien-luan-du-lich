// src/models/san/duyetPhongModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');
const { WHERE_PHONG_DAI_DIEN_HOAC_DOC_LAP } = require('../../shared/utils/phongCongKhai');
const { mapPhongDienTich } = require('../../shared/utils/phongDienTich');

const STATUS_APPROVED = 'TTDP03';
const STATUS_REJECTED = 'TTDP04';

/** Điều kiện lọc dùng chung cho câu đếm và câu lấy dữ liệu. */
function buildFilter({ q, status, th_ma: thMa, xa_ma: xaMa, ks_ma: ksMa }) {
  const params = [];
  const clauses = [
    "tt.ttdp_ma <> 'TTDP01'",
    WHERE_PHONG_DAI_DIEN_HOAC_DOC_LAP,
  ];

  const keyword = likePattern(q);
  if (keyword) {
    params.push(keyword);
    clauses.push(
      `(p.phong_ma ILIKE $${params.length} OR p.phong_ten ILIKE $${params.length} OR p.phong_so ILIKE $${params.length} OR ks.ks_ten ILIKE $${params.length})`
    );
  }

  if (status) {
    params.push(status);
    clauses.push(`tt.ttdp_ma = $${params.length}`);
  }

  // Lọc địa lý: khachsan.dc_ma -> dia_chi.xa_ma -> xa.th_ma
  if (thMa) {
    params.push(thMa);
    clauses.push(
      `EXISTS (
         SELECT 1
           FROM dia_chi dc
           JOIN xa x ON x.xa_ma = dc.xa_ma
          WHERE dc.dc_ma = ks.dc_ma
            AND x.th_ma = $${params.length}
       )`
    );
  }
  if (xaMa) {
    params.push(xaMa);
    clauses.push(
      `EXISTS (
         SELECT 1
           FROM dia_chi dc
          WHERE dc.dc_ma = ks.dc_ma
            AND dc.xa_ma = $${params.length}
       )`
    );
  }
  if (ksMa) {
    params.push(ksMa);
    clauses.push(`ks.ks_ma = $${params.length}`);
  }

  return { params, where: `WHERE ${clauses.join(' AND ')}` };
}

const DuyetPhongModel = {
  /** Danh sách phòng cần duyệt, phân trang phía server (PERF-07). */
  getPage: async ({ limit, offset, q, status, th_ma, xa_ma, ks_ma }) => {
    const { params, where } = buildFilter({ q, status, th_ma, xa_ma, ks_ma });
    const baseFrom = `
      FROM phong p
      JOIN tang t ON p.tang_stt = t.tang_stt
      JOIN khu k ON t.khu_ma = k.khu_ma
      JOIN khachsan ks ON k.ks_ma = ks.ks_ma
      LEFT JOIN nganhdichvu ndv ON p.ndv_ma = ndv.ndv_ma
      LEFT JOIN danhmucphong dmp ON p.dmp_ma = dmp.dmp_ma
      LEFT JOIN loaiphong lp ON p.lp_ma = lp.lp_ma
      JOIN LATERAL (
        SELECT c.ttdp_ma, t2.ttdp_ten, c.thoigian, c.yeu_cau_ks, c.phan_hoi_san
          FROM chi_tiet_tt_duyet_phong c
          JOIN trang_thai_duyet_phong t2 ON c.ttdp_ma = t2.ttdp_ma
         WHERE c.phong_ma = p.phong_ma
         ORDER BY c.thoigian DESC, c.id DESC
         LIMIT 1
      ) tt ON TRUE`;

    const [items, count] = await Promise.all([
      db.query(
        `SELECT p.phong_ma, p.phong_ten, p.phong_so, p.phong_succhua, p.phong_dientich, p.tang_stt, k.khu_ma,
                p.nhom_phong_ma, p.is_dai_dien,
                ks.ks_ten AS ten_khach_san, ks.ks_ma,
                ndv.ndv_ten, dmp.dmp_ten, lp.lp_ten,
                tt.ttdp_ma, tt.ttdp_ten, tt.thoigian, tt.yeu_cau_ks, tt.phan_hoi_san,
                COALESCE((
                  SELECT COUNT(*)::int
                    FROM phong con
                   WHERE con.nhom_phong_ma = p.nhom_phong_ma
                     AND con.is_dai_dien = FALSE
                ), 0) AS so_phong_vat_ly
           ${baseFrom}
           ${where}
          ORDER BY tt.thoigian DESC
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
      db.query(
        `SELECT COUNT(*)::int AS total
           FROM phong p
           JOIN tang t ON p.tang_stt = t.tang_stt
           JOIN khu k ON t.khu_ma = k.khu_ma
           JOIN khachsan ks ON k.ks_ma = ks.ks_ma
           JOIN LATERAL (
             SELECT c.ttdp_ma
               FROM chi_tiet_tt_duyet_phong c
              WHERE c.phong_ma = p.phong_ma
              ORDER BY c.thoigian DESC, c.id DESC
              LIMIT 1
           ) tt ON TRUE
           ${where}`,
        params
      ),
    ]);

    return { items: items.rows.map(mapPhongDienTich), total: count.rows[0].total };
  },

  /**
   * Chi tiết phòng phục vụ màn duyệt (admin, chỉ đọc): thông tin phòng + tên
   * khu/tầng/khách sạn/ngành/danh mục/loại + trạng thái mới nhất + số phòng vật lý.
   */
  getDetail: async (phongMa) => {
    const { rows } = await db.query(
      `SELECT p.phong_ma, p.phong_ten, p.phong_so, p.phong_succhua, p.phong_dientich, p.tang_stt,
              p.nhom_phong_ma, p.is_dai_dien, p.ndv_ma,
              k.khu_ma, k.khu_ten, t.tang_ten,
              ks.ks_ma, ks.ks_ten AS ten_khach_san,
              ndv.ndv_ten, dmp.dmp_ten, lp.lp_ten,
              tt.ttdp_ma, tt.ttdp_ten, tt.thoigian, tt.yeu_cau_ks, tt.phan_hoi_san,
              (SELECT r.phong_ma
                 FROM phong r
                WHERE r.nhom_phong_ma = p.nhom_phong_ma
                  AND r.is_dai_dien = TRUE
                LIMIT 1) AS dai_dien_ma,
              COALESCE((
                SELECT COUNT(*)::int
                  FROM phong con
                 WHERE con.nhom_phong_ma = p.nhom_phong_ma
                   AND con.is_dai_dien = FALSE
              ), 0) AS so_phong_vat_ly
         FROM phong p
         JOIN tang t ON p.tang_stt = t.tang_stt
         JOIN khu k ON t.khu_ma = k.khu_ma
         JOIN khachsan ks ON k.ks_ma = ks.ks_ma
         LEFT JOIN nganhdichvu ndv ON p.ndv_ma = ndv.ndv_ma
         LEFT JOIN danhmucphong dmp ON p.dmp_ma = dmp.dmp_ma
         LEFT JOIN loaiphong lp ON p.lp_ma = lp.lp_ma
         JOIN LATERAL (
           SELECT c.ttdp_ma, t2.ttdp_ten, c.thoigian, c.yeu_cau_ks, c.phan_hoi_san
             FROM chi_tiet_tt_duyet_phong c
             JOIN trang_thai_duyet_phong t2 ON c.ttdp_ma = t2.ttdp_ma
            WHERE c.phong_ma = p.phong_ma
            ORDER BY c.thoigian DESC, c.id DESC
            LIMIT 1
         ) tt ON TRUE
        WHERE p.phong_ma = $1`,
      [phongMa]
    );
    return mapPhongDienTich(rows[0] || null);
  },

  /** Khung giờ của khách sạn, dùng để hiện tên khung giờ trong bảng giá. */
  getKhungGio: async (ksMa) => {
    const { rows } = await db.query(
      `SELECT kg_ma, kg_ten, kg_checkin, kg_checkout
         FROM phong_khung_gio
        WHERE ks_ma = $1
        ORDER BY kg_checkin ASC, kg_ma ASC`,
      [ksMa]
    );
    return rows;
  },

  getRoom: async (phongMa, client = db) => {
    const { rows } = await client.query(
      `SELECT p.phong_ma, p.is_dai_dien, p.nhom_phong_ma,
              (SELECT r.phong_ma
                 FROM phong r
                WHERE r.nhom_phong_ma = p.nhom_phong_ma
                  AND r.is_dai_dien = TRUE
                LIMIT 1) AS dai_dien_ma
         FROM phong p
        WHERE p.phong_ma = $1`,
      [phongMa]
    );
    return rows[0] || null;
  },

  getLatestStatus: async (phongMa, client = db) => {
    const { rows } = await client.query(
      `SELECT ttdp_ma
         FROM chi_tiet_tt_duyet_phong
        WHERE phong_ma = $1
        ORDER BY thoigian DESC, id DESC
        LIMIT 1`,
      [phongMa]
    );
    return rows[0]?.ttdp_ma || null;
  },

  statusExists: async (ttdpMa) => {
    const { rows } = await db.query(
      'SELECT 1 FROM trang_thai_duyet_phong WHERE ttdp_ma = $1',
      [ttdpMa]
    );
    return rows.length > 0;
  },

  insertStatus: async ({ phong_ma, ttdp_ma, phan_hoi_san }, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, phan_hoi_san)
       VALUES ($1, $2, $3)
       RETURNING phong_ma, ttdp_ma, thoigian, phan_hoi_san`,
      [phong_ma, ttdp_ma, phan_hoi_san ?? null]
    );
    return rows[0];
  },
};

module.exports = DuyetPhongModel;
module.exports.STATUS_APPROVED = STATUS_APPROVED;
module.exports.STATUS_REJECTED = STATUS_REJECTED;
