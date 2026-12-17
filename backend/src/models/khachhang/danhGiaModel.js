// src/models/khachhang/danhGiaModel.js
const db = require('../../config/db');

/**
 * Đánh giá **phòng** (`danhgiaphong`), **dịch vụ khách sạn** (`danhgiadichvuks`) và
 * **tiêu chí khách sạn** (`danhgiakhachsan` — vệ sinh/phục vụ) — DG-11.
 * UC-KH-DANHGIA-01, UC-KH-DANHGIA-02, UC-KS-DANHGIA-02.
 *
 * Chỉ SQL + map row (BE-MD-01). Hai bảng phòng/dịch vụ có `thoidiem` trong khoá chính nên
 * service kiểm trùng trong transaction; bảng tiêu chí có PK `(hdks_ma, dgks_loai)` nên
 * CSDL tự chặn trùng. `khoaDon` giữ khoá đơn để hai lần gửi đồng thời không tạo hai nhận xét.
 */

/** Ba loại nhận xét hợp nhất thành một danh sách đọc chung. */
const UNION_TAT_CA = `
  FROM (
    SELECT 'phong'::text AS loai,
           g.hdks_ma,
           g.phong_ma AS ma_doi_tuong,
           COALESCE(dmp.dmp_ten, p.phong_ten) AS doi_tuong,
           g.dgp_sao AS sao,
           g.dgp_noidung AS noidung,
           g.dgp_phanhoi AS phanhoi,
           g.dgp_phanhoi_thoidiem AS phanhoi_thoidiem,
           g.dgp_thoidiem AS thoidiem,
           h.hdks_tenkhach AS ten_khach
      FROM danhgiaphong g
      JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
      JOIN phong p ON p.phong_ma = g.phong_ma
      LEFT JOIN danhmucphong dmp ON dmp.dmp_ma = p.dmp_ma
     WHERE h.ks_ma = $1
    UNION ALL
    SELECT 'dichvu'::text,
           g.hdks_ma,
           g.dvks_ma,
           v.dvks_ten,
           g.dgdv_ks_sao,
           g.dgdv_ks_noidung,
           g.dgdv_ks_phanhoi,
           g.dgdv_ks_phanhoi_thoidiem,
           g.dgdv_ks_thoidiem,
           h.hdks_tenkhach
      FROM danhgiadichvuks g
      JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
      JOIN dichvuks v ON v.dvks_ma = g.dvks_ma
     WHERE h.ks_ma = $1
    UNION ALL
    SELECT CASE g.dgks_loai WHEN 'VESINH' THEN 'vesinh' ELSE 'phucvu' END,
           g.hdks_ma,
           g.dgks_loai,
           CASE g.dgks_loai
             WHEN 'VESINH' THEN 'Vệ sinh khách sạn'
             ELSE 'Phục vụ khách sạn'
           END,
           g.dgks_sao,
           g.dgks_noidung,
           g.dgks_phanhoi,
           g.dgks_phanhoi_thoidiem,
           g.dgks_thoidiem,
           h.hdks_tenkhach
      FROM danhgiakhachsan g
      JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
     WHERE h.ks_ma = $1
  ) tc`;

const COT_NHAN_XET = `
  tc.loai, tc.hdks_ma, tc.ma_doi_tuong, tc.doi_tuong, tc.sao,
  tc.noidung, tc.phanhoi, tc.phanhoi_thoidiem, tc.thoidiem, tc.ten_khach`;

const DanhGiaModel = {
  /** Giữ khoá một đơn cho tới hết transaction — chặn hai lần gửi song song. */
  khoaDon: async (client, hdksMa) => {
    const { rows } = await client.query(
      'SELECT hdks_ma FROM hoadonkhachsan WHERE hdks_ma = $1 FOR UPDATE',
      [hdksMa]
    );
    return rows[0] || null;
  },

  /** Nhận xét đã có của một đơn (phòng + dịch vụ + tiêu chí) để chặn trùng và hiển thị lại. */
  getDanhGiaTheoDon: async (hdksMa, client = db) => {
    const [phong, dichVu, tieuChi] = await Promise.all([
      client.query(
        `SELECT g.phong_ma, g.dgp_sao AS sao, g.dgp_noidung AS noidung,
                g.dgp_phanhoi AS phanhoi,
                g.dgp_phanhoi_thoidiem AS phanhoi_thoidiem,
                g.dgp_thoidiem AS thoidiem
           FROM danhgiaphong g
          WHERE g.hdks_ma = $1
          ORDER BY g.dgp_thoidiem DESC
          LIMIT 100`,
        [hdksMa]
      ),
      client.query(
        `SELECT g.dvks_ma, g.dgdv_ks_sao AS sao, g.dgdv_ks_noidung AS noidung,
                g.dgdv_ks_phanhoi AS phanhoi,
                g.dgdv_ks_phanhoi_thoidiem AS phanhoi_thoidiem,
                g.dgdv_ks_thoidiem AS thoidiem
           FROM danhgiadichvuks g
          WHERE g.hdks_ma = $1
          ORDER BY g.dgdv_ks_thoidiem DESC
          LIMIT 100`,
        [hdksMa]
      ),
      client.query(
        `SELECT g.dgks_loai AS loai, g.dgks_sao AS sao, g.dgks_noidung AS noidung,
                g.dgks_phanhoi AS phanhoi,
                g.dgks_phanhoi_thoidiem AS phanhoi_thoidiem,
                g.dgks_thoidiem AS thoidiem
           FROM danhgiakhachsan g
          WHERE g.hdks_ma = $1
          ORDER BY g.dgks_thoidiem DESC
          LIMIT 10`,
        [hdksMa]
      ),
    ]);
    return { phong: phong.rows, dichVu: dichVu.rows, tieuChi: tieuChi.rows };
  },

  /** Nhãn danh mục phòng cho các phòng của đơn (màn khách không thấy tên/số phòng vật lý). */
  getNhanPhong: async (phongMaList) => {
    if (!phongMaList.length) return [];
    const { rows } = await db.query(
      `SELECT p.phong_ma, p.dmp_ma, dmp.dmp_ten
         FROM phong p
         LEFT JOIN danhmucphong dmp ON dmp.dmp_ma = p.dmp_ma
        WHERE p.phong_ma = ANY($1)
        LIMIT 100`,
      [phongMaList]
    );
    return rows;
  },

  insertPhong: async (client, { hdksMa, phongMa, sao, noiDung }) => {
    const { rows } = await client.query(
      `INSERT INTO danhgiaphong
         (hdks_ma, phong_ma, dgp_thoidiem, dgp_sao, dgp_noidung, dgp_phanhoi)
       VALUES ($1, $2, NOW(), $3, $4, NULL)
       RETURNING phong_ma, dgp_sao AS sao, dgp_thoidiem AS thoidiem`,
      [hdksMa, phongMa, sao, noiDung]
    );
    return rows[0];
  },

  insertDichVu: async (client, { hdksMa, dvksMa, sao, noiDung }) => {
    const { rows } = await client.query(
      `INSERT INTO danhgiadichvuks
         (hdks_ma, dvks_ma, dgdv_ks_thoidiem, dgdv_ks_sao, dgdv_ks_noidung, dgdv_ks_phanhoi)
       VALUES ($1, $2, NOW(), $3, $4, NULL)
       RETURNING dvks_ma, dgdv_ks_sao AS sao, dgdv_ks_thoidiem AS thoidiem`,
      [hdksMa, dvksMa, sao, noiDung]
    );
    return rows[0];
  },

  /** Một tiêu chí (vệ sinh/phục vụ) của đơn — PK `(hdks_ma, dgks_loai)` chặn trùng. */
  insertTieuChi: async (client, { hdksMa, loai, sao, noiDung }) => {
    const { rows } = await client.query(
      `INSERT INTO danhgiakhachsan
         (hdks_ma, dgks_loai, dgks_thoidiem, dgks_sao, dgks_noidung, dgks_phanhoi)
       VALUES ($1, $2, NOW(), $3, $4, NULL)
       RETURNING dgks_loai AS loai, dgks_sao AS sao, dgks_thoidiem AS thoidiem`,
      [hdksMa, loai, sao, noiDung]
    );
    return rows[0];
  },

  /**
   * Ghi lại điểm khách sạn (`khachsan.ks_danhgia`, numeric(3,2)) = trung bình sao
   * **đánh giá phòng** của khách sạn. Hệ thống tự tính — UC-KS-DANHGIA-01 vẫn giữ
   * nguyên luật "client không gửi được trường này". Vệ sinh/phục vụ **không** trộn vào
   * cột này; chúng tính lúc đọc (DG-15).
   */
  capNhatDiemKhachSan: async (client, ksMa) => {
    const { rows } = await client.query(
      `UPDATE khachsan ks
          SET ks_danhgia = (
                SELECT ROUND(AVG(g.dgp_sao)::numeric, 2)
                  FROM danhgiaphong g
                  JOIN phong p ON p.phong_ma = g.phong_ma
                  JOIN danhmucphong dmp ON dmp.dmp_ma = p.dmp_ma
                 WHERE dmp.ks_ma = ks.ks_ma
                   AND g.dgp_sao IS NOT NULL
              )
        WHERE ks.ks_ma = $1
        RETURNING ks.ks_danhgia::float8 AS ks_danhgia`,
      [ksMa]
    );
    return rows[0] || null;
  },

  // ===== Công khai: phòng =====

  /** Điểm trung bình + số nhận xét của **một phòng vật lý**. */
  getTomTatPhong: async (phongMa) => {
    const { rows } = await db.query(
      `SELECT ROUND(AVG(g.dgp_sao)::numeric, 1)::float8 AS diem_trung_binh,
              COUNT(*)::int AS so_danh_gia
         FROM danhgiaphong g
        WHERE g.phong_ma = $1
          AND g.dgp_sao IS NOT NULL`,
      [phongMa]
    );
    return rows[0] || { diem_trung_binh: null, so_danh_gia: 0 };
  },

  listDanhGiaPhong: async ({ phongMa, limit, offset }) => {
    const { rows } = await db.query(
      `SELECT h.hdks_tenkhach AS ten_khach, g.dgp_sao AS sao,
              g.dgp_noidung AS noidung, g.dgp_phanhoi AS phanhoi,
              g.dgp_phanhoi_thoidiem AS phanhoi_thoidiem,
              g.dgp_thoidiem AS thoidiem
         FROM danhgiaphong g
         JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
        WHERE g.phong_ma = $1
        ORDER BY g.dgp_thoidiem DESC
        LIMIT $2 OFFSET $3`,
      [phongMa, limit, offset]
    );
    return rows;
  },

  countDanhGiaPhong: async (phongMa) => {
    const { rows } = await db.query(
      'SELECT COUNT(*)::int AS total FROM danhgiaphong WHERE phong_ma = $1',
      [phongMa]
    );
    return rows[0].total;
  },

  // ===== Công khai: khách sạn =====

  /**
   * Điểm khách sạn (`ks_danhgia` = trung bình sao phòng) + điểm dịch vụ + điểm vệ sinh/phục vụ
   * (tính lúc đọc, DG-15) + số nhận xét tách theo 4 loại.
   * `null` khi mã khách sạn không tồn tại (service trả 404).
   */
  getTomTatKhachSan: async (ksMa) => {
    const { rows } = await db.query(
      `SELECT ks.ks_ma, ks.ks_danhgia::float8 AS diem_trung_binh,
              (SELECT ROUND(AVG(g.dgdv_ks_sao)::numeric, 1)::float8
                 FROM danhgiadichvuks g
                 JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
                WHERE h.ks_ma = ks.ks_ma) AS diem_dichvu,
              (SELECT ROUND(AVG(g.dgks_sao)::numeric, 2)::float8
                 FROM danhgiakhachsan g
                 JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
                WHERE h.ks_ma = ks.ks_ma AND g.dgks_loai = 'VESINH') AS diem_vesinh,
              (SELECT ROUND(AVG(g.dgks_sao)::numeric, 2)::float8
                 FROM danhgiakhachsan g
                 JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
                WHERE h.ks_ma = ks.ks_ma AND g.dgks_loai = 'PHUCVU') AS diem_phucvu,
              (SELECT COUNT(*)::int
                 FROM danhgiaphong g
                 JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
                WHERE h.ks_ma = ks.ks_ma) AS so_danh_gia_phong,
              (SELECT COUNT(*)::int
                 FROM danhgiadichvuks g
                 JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
                WHERE h.ks_ma = ks.ks_ma) AS so_danh_gia_dichvu,
              (SELECT COUNT(*)::int
                 FROM danhgiakhachsan g
                 JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
                WHERE h.ks_ma = ks.ks_ma AND g.dgks_loai = 'VESINH') AS so_danh_gia_vesinh,
              (SELECT COUNT(*)::int
                 FROM danhgiakhachsan g
                 JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
                WHERE h.ks_ma = ks.ks_ma AND g.dgks_loai = 'PHUCVU') AS so_danh_gia_phucvu
         FROM khachsan ks
        WHERE ks.ks_ma = $1`,
      [ksMa]
    );
    return rows[0] || null;
  },

  listDanhGiaKhachSan: async ({ ksMa, limit, offset }) => {
    const { rows } = await db.query(
      `SELECT ${COT_NHAN_XET}
       ${UNION_TAT_CA}
       ORDER BY tc.thoidiem DESC, tc.hdks_ma DESC, tc.loai ASC, tc.ma_doi_tuong ASC
       LIMIT $2 OFFSET $3`,
      [ksMa, limit, offset]
    );
    return rows;
  },

  countDanhGiaKhachSan: async (ksMa) => {
    const { rows } = await db.query(`SELECT COUNT(*)::int AS total ${UNION_TAT_CA}`, [ksMa]);
    return rows[0].total;
  },

  // ===== Màn khách sạn =====

  /** Thẻ tổng quan trang nhận xét của khách sạn: 4 điểm + tổng nhận xét + số chưa phản hồi. */
  getTongQuanKhachSan: async (ksMa) => {
    const { rows } = await db.query(
      `SELECT
         (SELECT ROUND(AVG(g.dgp_sao)::numeric, 1)::float8
            FROM danhgiaphong g
            JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
           WHERE h.ks_ma = $1) AS diem_phong,
         (SELECT ROUND(AVG(g.dgdv_ks_sao)::numeric, 1)::float8
            FROM danhgiadichvuks g
            JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
           WHERE h.ks_ma = $1) AS diem_dichvu,
         (SELECT ROUND(AVG(g.dgks_sao)::numeric, 2)::float8
            FROM danhgiakhachsan g
            JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
           WHERE h.ks_ma = $1 AND g.dgks_loai = 'VESINH') AS diem_vesinh,
         (SELECT ROUND(AVG(g.dgks_sao)::numeric, 2)::float8
            FROM danhgiakhachsan g
            JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
           WHERE h.ks_ma = $1 AND g.dgks_loai = 'PHUCVU') AS diem_phucvu,
         (SELECT COUNT(*)::int
            FROM danhgiaphong g
            JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
           WHERE h.ks_ma = $1)
       + (SELECT COUNT(*)::int
            FROM danhgiadichvuks g
            JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
           WHERE h.ks_ma = $1)
       + (SELECT COUNT(*)::int
            FROM danhgiakhachsan g
            JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
           WHERE h.ks_ma = $1) AS so_nhan_xet,
         (SELECT COUNT(*)::int
            FROM danhgiaphong g
            JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
           WHERE h.ks_ma = $1 AND g.dgp_phanhoi IS NULL)
       + (SELECT COUNT(*)::int
            FROM danhgiadichvuks g
            JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
           WHERE h.ks_ma = $1 AND g.dgdv_ks_phanhoi IS NULL)
       + (SELECT COUNT(*)::int
            FROM danhgiakhachsan g
            JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
           WHERE h.ks_ma = $1 AND g.dgks_phanhoi IS NULL) AS so_chua_phan_hoi`,
      [ksMa]
    );
    return (
      rows[0] || {
        diem_phong: null,
        diem_dichvu: null,
        diem_vesinh: null,
        diem_phucvu: null,
        so_nhan_xet: 0,
        so_chua_phan_hoi: 0,
      }
    );
  },

  /** Danh sách nhận xét của khách sạn: lọc 4 loại/số sao/chưa phản hồi, phân trang server. */
  listChoKhachSan: async ({ ksMa, limit, offset, loai, sao, chuaPhanHoi }) => {
    const { rows } = await db.query(
      `SELECT ${COT_NHAN_XET}
       ${UNION_TAT_CA}
       WHERE ($2::text IS NULL OR tc.loai = $2)
         AND ($3::int IS NULL OR tc.sao = $3)
         AND ($4::boolean IS NOT TRUE OR tc.phanhoi IS NULL)
       ORDER BY tc.thoidiem DESC, tc.hdks_ma DESC, tc.loai ASC, tc.ma_doi_tuong ASC
       LIMIT $5 OFFSET $6`,
      [ksMa, loai, sao, chuaPhanHoi, limit, offset]
    );
    return rows;
  },

  countChoKhachSan: async ({ ksMa, loai, sao, chuaPhanHoi }) => {
    const { rows } = await db.query(
      `SELECT COUNT(*)::int AS total
       ${UNION_TAT_CA}
       WHERE ($2::text IS NULL OR tc.loai = $2)
         AND ($3::int IS NULL OR tc.sao = $3)
         AND ($4::boolean IS NOT TRUE OR tc.phanhoi IS NULL)`,
      [ksMa, loai, sao, chuaPhanHoi]
    );
    return rows[0].total;
  },

  /**
   * Khách sạn phản hồi một nhận xét phòng của **chính khách sạn mình**.
   * Chỉ ghi khi chưa có phản hồi (1 lần/nhận xét) và ghi kèm thời điểm (DG-14).
   */
  updatePhanHoiPhong: async ({ ksMa, hdksMa, phongMa, phanHoi }) => {
    const { rows } = await db.query(
      `UPDATE danhgiaphong g
          SET dgp_phanhoi = $4, dgp_phanhoi_thoidiem = NOW()
         FROM hoadonkhachsan h
        WHERE h.hdks_ma = g.hdks_ma
          AND h.ks_ma = $1
          AND g.hdks_ma = $2
          AND g.phong_ma = $3
          AND g.dgp_phanhoi IS NULL
        RETURNING g.hdks_ma, g.phong_ma AS ma_doi_tuong,
                  g.dgp_sao AS sao, g.dgp_noidung AS noidung,
                  g.dgp_phanhoi AS phanhoi,
                  g.dgp_phanhoi_thoidiem AS phanhoi_thoidiem,
                  g.dgp_thoidiem AS thoidiem`,
      [ksMa, hdksMa, phongMa, phanHoi]
    );
    return rows[0] || null;
  },

  /** Nhận xét phòng đã có của khách sạn — phân biệt 404 (không có) với 409 (đã phản hồi). */
  findPhongCuaKhachSan: async ({ ksMa, hdksMa, phongMa }) => {
    const { rows } = await db.query(
      `SELECT g.phong_ma AS ma_doi_tuong, g.dgp_phanhoi AS phanhoi
         FROM danhgiaphong g
         JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
        WHERE h.ks_ma = $1 AND g.hdks_ma = $2 AND g.phong_ma = $3`,
      [ksMa, hdksMa, phongMa]
    );
    return rows[0] || null;
  },

  /** Khách sạn phản hồi một nhận xét dịch vụ của **chính khách sạn mình**. */
  updatePhanHoiDichVu: async ({ ksMa, hdksMa, dvksMa, phanHoi }) => {
    const { rows } = await db.query(
      `UPDATE danhgiadichvuks g
          SET dgdv_ks_phanhoi = $4, dgdv_ks_phanhoi_thoidiem = NOW()
         FROM hoadonkhachsan h
        WHERE h.hdks_ma = g.hdks_ma
          AND h.ks_ma = $1
          AND g.hdks_ma = $2
          AND g.dvks_ma = $3
          AND g.dgdv_ks_phanhoi IS NULL
        RETURNING g.hdks_ma, g.dvks_ma AS ma_doi_tuong,
                  g.dgdv_ks_sao AS sao, g.dgdv_ks_noidung AS noidung,
                  g.dgdv_ks_phanhoi AS phanhoi,
                  g.dgdv_ks_phanhoi_thoidiem AS phanhoi_thoidiem,
                  g.dgdv_ks_thoidiem AS thoidiem`,
      [ksMa, hdksMa, dvksMa, phanHoi]
    );
    return rows[0] || null;
  },

  /** Nhận xét dịch vụ đã có của khách sạn — phân biệt 404 với 409. */
  findDichVuCuaKhachSan: async ({ ksMa, hdksMa, dvksMa }) => {
    const { rows } = await db.query(
      `SELECT g.dvks_ma AS ma_doi_tuong, g.dgdv_ks_phanhoi AS phanhoi
         FROM danhgiadichvuks g
         JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
        WHERE h.ks_ma = $1 AND g.hdks_ma = $2 AND g.dvks_ma = $3`,
      [ksMa, hdksMa, dvksMa]
    );
    return rows[0] || null;
  },

  /** Khách sạn phản hồi nhận xét vệ sinh/phục vụ của **chính khách sạn mình**. */
  updatePhanHoiTieuChi: async ({ ksMa, hdksMa, loai, phanHoi }) => {
    const { rows } = await db.query(
      `UPDATE danhgiakhachsan g
          SET dgks_phanhoi = $4, dgks_phanhoi_thoidiem = NOW()
         FROM hoadonkhachsan h
        WHERE h.hdks_ma = g.hdks_ma
          AND h.ks_ma = $1
          AND g.hdks_ma = $2
          AND g.dgks_loai = $3
          AND g.dgks_phanhoi IS NULL
        RETURNING g.hdks_ma, g.dgks_loai AS ma_doi_tuong,
                  g.dgks_sao AS sao, g.dgks_noidung AS noidung,
                  g.dgks_phanhoi AS phanhoi,
                  g.dgks_phanhoi_thoidiem AS phanhoi_thoidiem,
                  g.dgks_thoidiem AS thoidiem`,
      [ksMa, hdksMa, loai, phanHoi]
    );
    return rows[0] || null;
  },

  /** Nhận xét tiêu chí đã có — phân biệt 404 với 409. */
  findTieuChiCuaKhachSan: async ({ ksMa, hdksMa, loai }) => {
    const { rows } = await db.query(
      `SELECT g.dgks_loai AS ma_doi_tuong, g.dgks_phanhoi AS phanhoi
         FROM danhgiakhachsan g
         JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
        WHERE h.ks_ma = $1 AND g.hdks_ma = $2 AND g.dgks_loai = $3`,
      [ksMa, hdksMa, loai]
    );
    return rows[0] || null;
  },
};

module.exports = DanhGiaModel;
