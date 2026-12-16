// src/models/shared/phieuThuPhiSanModel.js
const db = require('../../config/db');
const {
  SO_NGAY_HAN_PHI_SAN,
  HAN_QUA_HAN,
  HAN_SAP_DEN_HAN,
  SO_NGAY_SAP_DEN_HAN,
} = require('../../shared/constants/phiSan');

/**
 * Phiếu thu **phí sàn** của khách sạn (`thanhtoan_phisan`) — sổ công nợ + giao dịch QR
 * mà khách sạn dùng để trả phần phí sàn đã giữ lại từ tiền khách
 * (UC-ADM-PHISAN-01, UC-KS-PHISAN-01).
 *
 * Chỉ SQL + map row (BE-MD-01); hàm ghi nhận `client` để service chạy trong transaction.
 *
 * Quy ước:
 * - Hạn trả nằm trên **từng đơn**: `hoadonkhachsan.hdks_phisan_han` = ngày khách trả tiền
 *   + 15 ngày (`PHISAN-01`). Đơn cũ chưa có hạn thì tính `hdks_thoidiemlaphd + 15`.
 * - Một khách sạn có tối đa **một phiếu mở** (`uq_ttps_ks_mo`); phiếu gom **mọi** đơn
 *   đã thanh toán chưa thuộc phiếu nào của khách sạn đó.
 * - `ttps_han` = hạn **sớm nhất** trong các đơn; `ttps_ky` = tháng của `ttps_han` (chỉ để
 *   báo cáo, **không** còn là khoá).
 * - `ttps_ma` = `PT########`, `ttps_noidung` = `"PT00000001 KS00000002"` để webhook đọc.
 * - `ttps_han_qr` = mốc hết hiệu lực **mã QR** (`now() + 15 phút`, `PHISAN-13`); `NULL`
 *   nghĩa là chưa mở lần nào. Khác `ttps_han` (hạn trả phí sàn).
 * - Trạng thái: `CHUA_THANH_TOAN` → `DA_THANH_TOAN`.
 */

const COT = `
  p.ttps_ma, p.stmdtl_ma, p.ks_ma, p.ttps_ky,
  to_char(p.ttps_tungay, 'YYYY-MM-DD') AS ttps_tungay,
  to_char(p.ttps_denngay, 'YYYY-MM-DD') AS ttps_denngay,
  to_char(p.ttps_han, 'YYYY-MM-DD') AS ttps_han,
  p.ttps_nhg_ma, p.ttps_sotaikhoan, p.ttps_chutaikhoan, p.ttps_sotien,
  p.ttps_trangthai, p.ttps_noidung, p.ttps_thoidiemtt, p.ttps_ma_giaodich,
  p.ttps_congtt, p.ttps_taoluc, p.ttps_han_qr,
  k.ks_ten,
  n.nhg_ten, n.nhg_bin`;

const JOIN = `
  FROM thanhtoan_phisan p
  JOIN khachsan k ON k.ks_ma = p.ks_ma
  LEFT JOIN nganhang n ON n.nhg_ma = p.ttps_nhg_ma`;

/**
 * Số đơn / số đơn trễ / số ngày trễ — subquery để trang danh sách không N+1 (PERF-07).
 * Ngày so sánh để tính trễ: ngày phiếu được trả, hoặc hôm nay nếu còn nợ.
 */
const SO_DON = `
  (SELECT COUNT(*)::int FROM hoadonkhachsan h WHERE h.hdks_ttps_ma = p.ttps_ma) AS so_don,
  (SELECT COUNT(*)::int
     FROM hoadonkhachsan h
    WHERE h.hdks_ttps_ma = p.ttps_ma
      AND h.hdks_phisan_han IS NOT NULL
      AND h.hdks_phisan_han < COALESCE(p.ttps_thoidiemtt::date, current_date)) AS so_don_tre,
  CASE WHEN p.ttps_han IS NULL THEN 0
       ELSE GREATEST(COALESCE(p.ttps_thoidiemtt::date, current_date) - p.ttps_han, 0)::int
  END AS so_ngay_tre`;

/** Lọc trạng thái + hạn (`$2` trạng thái, `$3` bộ lọc hạn). */
const LOC = `
  AND ($2::text IS NULL OR p.ttps_trangthai = $2)
  AND ($3::text IS NULL
       OR ($3 = '${HAN_QUA_HAN}'
           AND p.ttps_trangthai = 'CHUA_THANH_TOAN'
           AND p.ttps_han IS NOT NULL
           AND p.ttps_han < current_date)
       OR ($3 = '${HAN_SAP_DEN_HAN}'
           AND p.ttps_trangthai = 'CHUA_THANH_TOAN'
           AND p.ttps_han IS NOT NULL
           AND p.ttps_han >= current_date
           AND p.ttps_han <= current_date + ${SO_NGAY_SAP_DEN_HAN}))`;

const PhieuThuPhiSanModel = {
  listTheoSan: async ({ stmdtlMa, trangThai, han, limit, offset }, client = db) => {
    const { rows } = await client.query(
      `SELECT ${COT}, ${SO_DON}
         ${JOIN}
        WHERE p.stmdtl_ma = $1 ${LOC}
        ORDER BY p.ttps_han DESC NULLS LAST, k.ks_ten ASC, p.ttps_ma DESC
        LIMIT $4 OFFSET $5`,
      [stmdtlMa, trangThai || null, han || null, limit, offset]
    );
    return rows;
  },

  countTheoSan: async ({ stmdtlMa, trangThai, han }, client = db) => {
    const { rows } = await client.query(
      `SELECT COUNT(*)::int AS total
         FROM thanhtoan_phisan p
        WHERE p.stmdtl_ma = $1 ${LOC}`,
      [stmdtlMa, trangThai || null, han || null]
    );
    return rows[0].total;
  },

  listTheoKs: async ({ ksMa, trangThai, han, limit, offset }, client = db) => {
    const { rows } = await client.query(
      `SELECT ${COT}, ${SO_DON}
         ${JOIN}
        WHERE p.ks_ma = $1 ${LOC}
        ORDER BY p.ttps_han DESC NULLS LAST, p.ttps_ma DESC
        LIMIT $4 OFFSET $5`,
      [ksMa, trangThai || null, han || null, limit, offset]
    );
    return rows;
  },

  countTheoKs: async ({ ksMa, trangThai, han }, client = db) => {
    const { rows } = await client.query(
      `SELECT COUNT(*)::int AS total
         FROM thanhtoan_phisan p
        WHERE p.ks_ma = $1 ${LOC}`,
      [ksMa, trangThai || null, han || null]
    );
    return rows[0].total;
  },

  getOne: async (ttpsMa, client = db) => {
    const { rows } = await client.query(
      `SELECT ${COT}, ${SO_DON} ${JOIN} WHERE p.ttps_ma = $1`,
      [ttpsMa]
    );
    return rows[0] || null;
  },

  /** Phiếu của **chính** khách sạn đang đăng nhập (SEC-10). */
  getCuaKs: async (ksMa, ttpsMa, client = db) => {
    const { rows } = await client.query(
      `SELECT ${COT}, ${SO_DON} ${JOIN}
        WHERE p.ttps_ma = $1 AND p.ks_ma = $2`,
      [ttpsMa, ksMa]
    );
    return rows[0] || null;
  },

  /** Phiếu **đang mở** của khách sạn (tối đa một — `uq_ttps_ks_mo`). */
  getMoCuaKs: async (ksMa, client = db) => {
    const { rows } = await client.query(
      `SELECT ${COT}, ${SO_DON} ${JOIN}
        WHERE p.ks_ma = $1 AND p.ttps_trangthai = 'CHUA_THANH_TOAN'
        ORDER BY p.ttps_taoluc DESC
        LIMIT 1`,
      [ksMa]
    );
    return rows[0] || null;
  },

  /** Khoá phiếu để xử lý webhook (chống 2 request đồng thời cùng ghi nhận). */
  khoaTheoMa: async (client, ttpsMa) => {
    const { rows } = await client.query(
      `SELECT ${COT} ${JOIN} WHERE p.ttps_ma = $1 FOR UPDATE OF p`,
      [ttpsMa]
    );
    return rows[0] || null;
  },

  insert: async (client, data) => {
    const { rows } = await client.query(
      `INSERT INTO thanhtoan_phisan
         (ttps_ma, stmdtl_ma, ks_ma, ttps_ky, ttps_tungay, ttps_denngay, ttps_han,
          ttps_nhg_ma, ttps_sotaikhoan, ttps_chutaikhoan, ttps_sotien,
          ttps_noidung, ttps_trangthai)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       RETURNING ttps_ma`,
      [
        data.ttps_ma,
        data.stmdtl_ma,
        data.ks_ma,
        data.ttps_ky,
        data.ttps_tungay,
        data.ttps_denngay,
        data.ttps_han,
        data.ttps_nhg_ma ?? null,
        data.ttps_sotaikhoan ?? null,
        data.ttps_chutaikhoan ?? null,
        data.ttps_sotien,
        data.ttps_noidung ?? null,
        data.ttps_trangthai,
      ]
    );
    return rows[0];
  },

  /**
   * Bù thông tin nhận tiền cho phiếu tạo lúc sàn chưa cấu hình tài khoản: chốt snapshot
   * tài khoản + nội dung chuyển khoản đúng **một lần**, sau đó QR không đổi nữa.
   */
  capNhatTaiKhoan: async (client, { ttpsMa, nhgMa, soTaiKhoan, chuTaiKhoan, noiDung }) => {
    await client.query(
      `UPDATE thanhtoan_phisan
          SET ttps_nhg_ma = $2,
              ttps_sotaikhoan = $3,
              ttps_chutaikhoan = $4,
              ttps_noidung = $5
        WHERE ttps_ma = $1`,
      [ttpsMa, nhgMa, soTaiKhoan, chuTaiKhoan ?? null, noiDung]
    );
  },

  capNhatDaThanhToan: async (client, { ttpsMa, maGiaodich, raw }) => {
    await client.query(
      `UPDATE thanhtoan_phisan
          SET ttps_trangthai = 'DA_THANH_TOAN',
              ttps_thoidiemtt = now(),
              ttps_ma_giaodich = $2,
              ttps_congtt = 'SEPAY',
              ttps_raw = $3
        WHERE ttps_ma = $1`,
      [ttpsMa, maGiaodich, raw ?? null]
    );
  },

  /**
   * Chốt hạn hiệu lực **mã QR** cho phiếu còn nợ (`PHISAN-13`).
   *
   * Lần đọc đầu tiên đặt `now() + phut`; các lần sau giữ nguyên mốc cũ — hết hạn thì
   * khách sạn phải bấm "Tạo mã mới" (`datLaiHanQr`). `COALESCE` để hai tab mở cùng lúc
   * không đẩy hạn lên hai lần.
   *
   * @returns {Promise<Date|null>} mốc hết hiệu lực; `null` khi phiếu đã thanh toán
   */
  chotHanQr: async (client, { ttpsMa, phut }) => {
    const { rows } = await client.query(
      `UPDATE thanhtoan_phisan
          SET ttps_han_qr = COALESCE(ttps_han_qr, now() + make_interval(mins => $2))
        WHERE ttps_ma = $1
          AND ttps_trangthai = 'CHUA_THANH_TOAN'
        RETURNING ttps_han_qr`,
      [ttpsMa, phut]
    );
    return rows[0]?.ttps_han_qr ?? null;
  },

  /**
   * Gia hạn mã QR thêm `phut` phút ("Tạo mã mới") — **không** đổi số tiền, nội dung
   * chuyển khoản hay hạn trả phí sàn.
   *
   * @returns {Promise<Date|null>} mốc mới; `null` khi phiếu đã thanh toán
   */
  datLaiHanQr: async (client, { ttpsMa, phut }) => {
    const { rows } = await client.query(
      `UPDATE thanhtoan_phisan
          SET ttps_han_qr = now() + make_interval(mins => $2)
        WHERE ttps_ma = $1
          AND ttps_trangthai = 'CHUA_THANH_TOAN'
        RETURNING ttps_han_qr`,
      [ttpsMa, phut]
    );
    return rows[0]?.ttps_han_qr ?? null;
  },

  /** Đơn của một phiếu (phân trang phía server — FE-PAG-01). */
  listDonCuaPhieu: async ({ ttpsMa, limit, offset }, client = db) => {
    const { rows } = await client.query(
      `SELECT h.hdks_ma, h.hdks_thoidiemlaphd, h.hdks_tongtienthanhtoan,
              h.hdks_phisan, h.hdks_trangthai_tt,
              to_char(h.hdks_phisan_han, 'YYYY-MM-DD') AS hdks_phisan_han,
              CASE WHEN h.hdks_phisan_han IS NULL THEN 0
                   ELSE GREATEST(
                     COALESCE(p.ttps_thoidiemtt::date, current_date) - h.hdks_phisan_han, 0
                   )::int
              END AS so_ngay_tre
         FROM hoadonkhachsan h
         JOIN thanhtoan_phisan p ON p.ttps_ma = h.hdks_ttps_ma
        WHERE h.hdks_ttps_ma = $1
        ORDER BY h.hdks_thoidiemlaphd ASC NULLS LAST, h.hdks_ma ASC
        LIMIT $2 OFFSET $3`,
      [ttpsMa, limit, offset]
    );
    return rows;
  },

  countDonCuaPhieu: async (ttpsMa, client = db) => {
    const { rows } = await client.query(
      `SELECT COUNT(*)::int AS total FROM hoadonkhachsan WHERE hdks_ttps_ma = $1`,
      [ttpsMa]
    );
    return rows[0].total;
  },

  /**
   * Khách sạn đang có đơn **đến hạn** (hạn ≤ hôm nay) mà chưa thuộc phiếu nào và chưa
   * có phiếu mở. Mỗi lần quét tối đa `limit` khách sạn để không khoá lâu.
   */
  nhomDonDenHan: async (client, { limit = 200, soNgayHan = SO_NGAY_HAN_PHI_SAN }) => {
    const { rows } = await client.query(
      `SELECT h.ks_ma,
              COUNT(*)::int AS so_don,
              SUM(h.hdks_phisan) AS tong_tien,
              to_char(
                MIN(COALESCE(h.hdks_phisan_han, h.hdks_thoidiemlaphd::date + $1::int)),
                'YYYY-MM-DD'
              ) AS han
         FROM hoadonkhachsan h
        WHERE h.hdks_ttps_ma IS NULL
          AND h.hdks_trangthai_tt = 'DA_THANH_TOAN'
          AND h.hdks_phisan > 0
          AND (h.hdks_phisan_han IS NOT NULL OR h.hdks_thoidiemlaphd IS NOT NULL)
          AND COALESCE(h.hdks_phisan_han, h.hdks_thoidiemlaphd::date + $1::int) <= current_date
          AND NOT EXISTS (
                SELECT 1
                  FROM thanhtoan_phisan p
                 WHERE p.ks_ma = h.ks_ma
                   AND p.ttps_trangthai = 'CHUA_THANH_TOAN'
              )
        GROUP BY 1
        ORDER BY MIN(COALESCE(h.hdks_phisan_han, h.hdks_thoidiemlaphd::date + $1::int)) ASC,
                 1 ASC
        LIMIT $2`,
      [soNgayHan, limit]
    );
    return rows;
  },

  /**
   * Khoá **mọi đơn đã thanh toán chưa thuộc phiếu** của một khách sạn để lập phiếu.
   *
   * Khoá dòng (`FOR UPDATE`) để webhook không chen vào giữa lúc tính tổng và lúc gắn
   * đơn: một đơn chỉ được ghi nhận đã thanh toán sau khi transaction này xong.
   */
  khoaDonChuaThu: async (client, { ksMa, soNgayHan = SO_NGAY_HAN_PHI_SAN }) => {
    const { rows } = await client.query(
      `SELECT h.hdks_ma,
              h.hdks_phisan,
              to_char(
                COALESCE(h.hdks_phisan_han, h.hdks_thoidiemlaphd::date + $2::int),
                'YYYY-MM-DD'
              ) AS han,
              to_char(h.hdks_thoidiemlaphd, 'YYYY-MM-DD') AS ngay_lap
         FROM hoadonkhachsan h
        WHERE h.ks_ma = $1
          AND h.hdks_ttps_ma IS NULL
          AND h.hdks_trangthai_tt = 'DA_THANH_TOAN'
          AND h.hdks_phisan > 0
          AND (h.hdks_phisan_han IS NOT NULL OR h.hdks_thoidiemlaphd IS NOT NULL)
        ORDER BY h.hdks_thoidiemlaphd ASC NULLS LAST, h.hdks_ma ASC
        FOR UPDATE OF h`,
      [ksMa, soNgayHan]
    );
    return rows;
  },

  /** Gắn đúng các đơn vừa khoá vào phiếu; trả về số đơn đã gắn. */
  ganDonVaoPhieu: async (client, { ttpsMa, dsHdksMa, soNgayHan = SO_NGAY_HAN_PHI_SAN }) => {
    if (!dsHdksMa || dsHdksMa.length === 0) return 0;

    const { rowCount } = await client.query(
      `UPDATE hoadonkhachsan
          SET hdks_ttps_ma = $1,
              hdks_phisan_han = COALESCE(hdks_phisan_han, hdks_thoidiemlaphd::date + $3::int)
        WHERE hdks_ma = ANY($2::varchar[])`,
      [ttpsMa, dsHdksMa, soNgayHan]
    );
    return rowCount;
  },

  /** Đơn chưa lập phiếu của khách sạn (khối "Sắp đến hạn" + nút "Trả ngay"). */
  donChuaLapPhieu: async ({ ksMa, soNgayHan = SO_NGAY_HAN_PHI_SAN }, client = db) => {
    const { rows } = await client.query(
      `SELECT COUNT(*)::int AS so_don,
              COALESCE(SUM(h.hdks_phisan), 0) AS tong_tien,
              to_char(
                MIN(COALESCE(h.hdks_phisan_han, h.hdks_thoidiemlaphd::date + $2::int)),
                'YYYY-MM-DD'
              ) AS han_gan_nhat,
              COUNT(*) FILTER (
                WHERE COALESCE(h.hdks_phisan_han, h.hdks_thoidiemlaphd::date + $2::int) < current_date
              )::int AS so_don_tre
         FROM hoadonkhachsan h
        WHERE h.ks_ma = $1
          AND h.hdks_ttps_ma IS NULL
          AND h.hdks_trangthai_tt = 'DA_THANH_TOAN'
          AND h.hdks_phisan > 0
          AND (h.hdks_phisan_han IS NOT NULL OR h.hdks_thoidiemlaphd IS NOT NULL)`,
      [ksMa, soNgayHan]
    );
    return rows[0];
  },

  /** Tổng công nợ / quá hạn / đã thu của một sàn (thẻ tổng hợp đầu trang). */
  tongHopTheoSan: async (stmdtlMa, client = db) => {
    const { rows } = await client.query(
      `SELECT COALESCE(SUM(ttps_sotien) FILTER (WHERE ttps_trangthai = 'CHUA_THANH_TOAN'), 0) AS chua_thu,
              COALESCE(SUM(ttps_sotien) FILTER (
                WHERE ttps_trangthai = 'CHUA_THANH_TOAN' AND ttps_han < current_date
              ), 0) AS qua_han,
              COALESCE(SUM(ttps_sotien) FILTER (WHERE ttps_trangthai = 'DA_THANH_TOAN'), 0) AS da_thu,
              COUNT(*) FILTER (WHERE ttps_trangthai = 'CHUA_THANH_TOAN')::int AS so_phieu_chua_thu,
              COUNT(*) FILTER (
                WHERE ttps_trangthai = 'CHUA_THANH_TOAN' AND ttps_han < current_date
              )::int AS so_phieu_qua_han
         FROM thanhtoan_phisan
        WHERE stmdtl_ma = $1`,
      [stmdtlMa]
    );
    return rows[0];
  },

  /** Tổng công nợ / quá hạn / đã trả của một khách sạn. */
  tongHopTheoKs: async (ksMa, client = db) => {
    const { rows } = await client.query(
      `SELECT COALESCE(SUM(ttps_sotien) FILTER (WHERE ttps_trangthai = 'CHUA_THANH_TOAN'), 0) AS chua_tra,
              COALESCE(SUM(ttps_sotien) FILTER (
                WHERE ttps_trangthai = 'CHUA_THANH_TOAN' AND ttps_han < current_date
              ), 0) AS qua_tra,
              COALESCE(SUM(ttps_sotien) FILTER (WHERE ttps_trangthai = 'DA_THANH_TOAN'), 0) AS da_tra,
              COUNT(*) FILTER (WHERE ttps_trangthai = 'CHUA_THANH_TOAN')::int AS so_phieu_chua_tra,
              COUNT(*) FILTER (
                WHERE ttps_trangthai = 'CHUA_THANH_TOAN' AND ttps_han < current_date
              )::int AS so_phieu_qua_tra
         FROM thanhtoan_phisan
        WHERE ks_ma = $1`,
      [ksMa]
    );
    return rows[0];
  },
};

module.exports = PhieuThuPhiSanModel;
