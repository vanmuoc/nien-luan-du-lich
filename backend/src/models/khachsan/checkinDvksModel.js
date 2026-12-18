// src/models/khachsan/checkinDvksModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');
const { TRANG_THAI_DICH_VU } = require('../../shared/constants/checkinDvks');
const {
  TTD_DA_DAT,
  TTD_DA_HUY,
  TT_CHUA_THANH_TOAN,
  TT_HOAN_TIEN,
} = require('../../shared/constants/thanhToan');

/**
 * Đọc/ghi dữ liệu màn "Lễ tân - nhận dịch vụ" (UC-KS-CHECKINDV-01, §7.19 `DVCI-01..DVCI-10`).
 * Chỉ SQL + map row (BE-MD-01). Trạng thái dòng dịch vụ tính **trong SQL** để lọc, sắp xếp
 * và phân trang phía server dùng đúng một nguồn (`DVCI-05`).
 *
 * Tham số cố định của `CTE_DICHVU`: `$1` = `ks_ma`, `$2` = ngày xem (`date`),
 * `$3` = giờ server (`timestamp`), `$4` = trạng thái dòng (có thể NULL),
 * `$5` = mẫu tìm kiếm `%...%` (có thể NULL).
 *
 * Một **dòng** = `chitiethd_dvks (hdks_ma, dvks_ma, cthd_dvks_ngay)`; số lượt đã bán là
 * `cthd_dvks_soluong`, số lượt khách đã dùng đếm từ `checkin_dvks`.
 */
const CTE_DICHVU = `
WITH dong AS (
  SELECT c.hdks_ma,
         c.dvks_ma,
         v.dvks_ten,
         TO_CHAR(c.cthd_dvks_ngay, 'YYYY-MM-DD') AS ngay,
         c.cthd_dvks_soluong::int AS so_luot,
         -- Thiếu giờ phục vụ (dữ liệu cũ) thì coi như mở cả ngày để không khoá oan.
         COALESCE(v.dvks_khunggiobatdauphucvu, time '00:00:00') AS gio_bat_dau,
         COALESCE(v.dvks_khunggiothoiphucvu, time '23:59:59') AS gio_ket_thuc,
         h.hdks_tenkhach,
         h.hdks_sdt,
         h.hdks_trangthai_tt,
         COALESCE(tt.ttd_ma, '${TTD_DA_DAT}') AS ttd_ma,
         COALESCE(k.da_dung, 0) AS da_dung,
         k.checkin,
         c.cthd_dvks_ngay + COALESCE(v.dvks_khunggiobatdauphucvu, time '00:00:00') AS bat_dau,
         c.cthd_dvks_ngay + COALESCE(v.dvks_khunggiothoiphucvu, time '23:59:59')
           + CASE WHEN COALESCE(v.dvks_khunggiothoiphucvu, time '23:59:59')
                     <= COALESCE(v.dvks_khunggiobatdauphucvu, time '00:00:00')
                  THEN interval '1 day' ELSE interval '0' END AS ket_thuc
    FROM chitiethd_dvks c
    JOIN dichvuks v ON v.dvks_ma = c.dvks_ma
    JOIN hoadonkhachsan h ON h.hdks_ma = c.hdks_ma
    LEFT JOIN LATERAL (
      SELECT ct.ttd_ma
        FROM chitiettrangthai_hdks ct
       WHERE ct.hdks_ma = h.hdks_ma
       ORDER BY ct.cttt_hdks_thoidiem DESC, ct.ttd_ma DESC
       LIMIT 1
    ) tt ON TRUE
    LEFT JOIN LATERAL (
      SELECT count(*)::int AS da_dung,
             json_agg(
               json_build_object(
                 'don_vi', x.cdv_donvi,
                 'luc', x.cdv_luc,
                 'ghi_chu', x.cdv_ghi_chu
               )
               ORDER BY x.cdv_donvi
             ) AS checkin
        FROM checkin_dvks x
       WHERE x.hdks_ma = c.hdks_ma
         AND x.dvks_ma = c.dvks_ma
         AND x.cdv_ngay = c.cthd_dvks_ngay
    ) k ON TRUE
   WHERE h.ks_ma = $1
     AND c.cthd_dvks_ngay = $2::date
     AND h.hdks_trangthai_tt <> '${TT_CHUA_THANH_TOAN}'
     AND h.hdks_trangthai_tt <> '${TT_HOAN_TIEN}'
     AND COALESCE(tt.ttd_ma, '${TTD_DA_DAT}') <> '${TTD_DA_HUY}'
),
xep AS (
  SELECT d.*,
         CASE
           WHEN d.da_dung >= d.so_luot THEN '${TRANG_THAI_DICH_VU.DA_DUNG}'
           WHEN $3::timestamp < d.bat_dau THEN '${TRANG_THAI_DICH_VU.CHUA_DUNG}'
           WHEN $3::timestamp >= d.ket_thuc THEN '${TRANG_THAI_DICH_VU.QUA_GIO}'
           ELSE '${TRANG_THAI_DICH_VU.DANG_DUNG}'
         END AS trang_thai
    FROM dong d
)`;

/** Mệnh đề lọc dùng chung cho danh sách / đếm / tổng quan (giữ nguyên `$4..$5`). */
const LOC_DONG = `
WHERE ($4::varchar IS NULL OR x.trang_thai = $4::varchar)
  AND ($5::varchar IS NULL
       OR x.hdks_ma ILIKE $5::varchar
       OR x.hdks_tenkhach ILIKE $5::varchar
       OR x.hdks_sdt ILIKE $5::varchar
       OR x.dvks_ten ILIKE $5::varchar)`;

/** Tham số gốc của `CTE_DICHVU` theo đúng thứ tự `$1..$5`. */
function thamSoGoc(ksMa, query) {
  return [
    ksMa,
    query.ngay,
    query.bayGio,
    query.trang_thai || null,
    likePattern(query.q),
  ];
}

const CheckinDvksModel = {
  /**
   * Một trang dòng dịch vụ của ngày đang xem (phân trang **phía server** - FE-PAG-01..04).
   * @param {string} ksMa
   * @param {object} query kết quả `validateDichVuQuery` + `bayGio`
   */
  getDongPage: async (ksMa, query) => {
    const params = thamSoGoc(ksMa, query);
    params.push(query.limit);
    const limitIndex = params.length;
    params.push(query.offset);
    const offsetIndex = params.length;

    const { rows } = await db.query(
      `${CTE_DICHVU}
       SELECT x.*
         FROM xep x
         ${LOC_DONG}
        ORDER BY CASE x.trang_thai
                   WHEN '${TRANG_THAI_DICH_VU.DANG_DUNG}' THEN 1
                   WHEN '${TRANG_THAI_DICH_VU.CHUA_DUNG}' THEN 2
                   WHEN '${TRANG_THAI_DICH_VU.QUA_GIO}' THEN 3
                   ELSE 4
                 END,
                 x.bat_dau,
                 x.hdks_ma,
                 x.dvks_ma
        LIMIT $${limitIndex} OFFSET $${offsetIndex}`,
      params
    );
    return rows;
  },

  /** Tổng số dòng dịch vụ sau bộ lọc (cho `meta.total`). */
  countDong: async (ksMa, query) => {
    const { rows } = await db.query(
      `${CTE_DICHVU}
       SELECT COUNT(*)::int AS total FROM xep x ${LOC_DONG}`,
      thamSoGoc(ksMa, query)
    );
    return rows[0]?.total ?? 0;
  },

  /** Thẻ tổng quan trên **toàn bộ** dòng sau bộ lọc (không chỉ trang hiện tại). */
  getTongQuan: async (ksMa, query) => {
    const { rows } = await db.query(
      `${CTE_DICHVU}
       SELECT COUNT(*)::int AS tong_dong,
              (COUNT(*) FILTER (WHERE x.trang_thai = '${TRANG_THAI_DICH_VU.DANG_DUNG}'))::int AS dang_dung,
              (COUNT(*) FILTER (WHERE x.trang_thai = '${TRANG_THAI_DICH_VU.CHUA_DUNG}'))::int AS chua_dung,
              (COUNT(*) FILTER (WHERE x.trang_thai = '${TRANG_THAI_DICH_VU.DA_DUNG}'))::int AS da_dung,
              (COUNT(*) FILTER (WHERE x.trang_thai = '${TRANG_THAI_DICH_VU.QUA_GIO}'))::int AS qua_gio,
              COALESCE(SUM(x.so_luot), 0)::int AS tong_luot,
              COALESCE(SUM(x.da_dung), 0)::int AS luot_da_dung
         FROM xep x
         ${LOC_DONG}`,
      thamSoGoc(ksMa, query)
    );

    const tong = rows[0] || {};
    return {
      tong_dong: tong.tong_dong ?? 0,
      dang_dung: tong.dang_dung ?? 0,
      chua_dung: tong.chua_dung ?? 0,
      da_dung: tong.da_dung ?? 0,
      qua_gio: tong.qua_gio ?? 0,
      tong_luot: tong.tong_luot ?? 0,
      luot_da_dung: tong.luot_da_dung ?? 0,
    };
  },

  /**
   * Khoá các dòng dịch vụ được chọn của **một đơn** trong transaction (`DVCI-07`).
   * Chỉ trả dòng có thật; service so số dòng để báo dòng không thuộc đơn.
   *
   * @param {import('pg').PoolClient} client
   * @param {string} hdksMa
   * @param {Array<{dvksMa:string, ngay:string}>} dong
   */
  getDongCuaDon: async (client, hdksMa, dong = []) => {
    const dvks = dong.map((item) => item.dvksMa);
    const ngay = dong.map((item) => item.ngay);

    const { rows } = await client.query(
      `SELECT c.dvks_ma,
              v.dvks_ten,
              TO_CHAR(c.cthd_dvks_ngay, 'YYYY-MM-DD') AS ngay,
              c.cthd_dvks_soluong::int AS so_luot,
              c.cthd_dvks_ngay + COALESCE(v.dvks_khunggiobatdauphucvu, time '00:00:00') AS bat_dau,
              c.cthd_dvks_ngay + COALESCE(v.dvks_khunggiothoiphucvu, time '23:59:59')
                + CASE WHEN COALESCE(v.dvks_khunggiothoiphucvu, time '23:59:59')
                          <= COALESCE(v.dvks_khunggiobatdauphucvu, time '00:00:00')
                       THEN interval '1 day' ELSE interval '0' END AS ket_thuc,
              COALESCE(k.da_dung, 0)::int AS da_dung
         FROM chitiethd_dvks c
         JOIN dichvuks v ON v.dvks_ma = c.dvks_ma
         LEFT JOIN LATERAL (
           SELECT count(*)::int AS da_dung
             FROM checkin_dvks x
            WHERE x.hdks_ma = c.hdks_ma
              AND x.dvks_ma = c.dvks_ma
              AND x.cdv_ngay = c.cthd_dvks_ngay
         ) k ON TRUE
        WHERE c.hdks_ma = $1
          AND (c.dvks_ma, c.cthd_dvks_ngay) IN (
                SELECT u.dvks_ma, u.ngay
                  FROM unnest($2::varchar[], $3::date[]) AS u(dvks_ma, ngay)
              )
        ORDER BY c.dvks_ma, c.cthd_dvks_ngay
        FOR UPDATE OF c`,
      [hdksMa, dvks, ngay]
    );
    return rows;
  },

  /** Các số thứ tự lượt đã dùng của một dòng — để chọn số lượt trống kế tiếp. */
  getDonViDaDung: async (client, { hdksMa, dvksMa, ngay }) => {
    const { rows } = await client.query(
      `SELECT cdv_donvi
         FROM checkin_dvks
        WHERE hdks_ma = $1 AND dvks_ma = $2 AND cdv_ngay = $3
        ORDER BY cdv_donvi`,
      [hdksMa, dvksMa, ngay]
    );
    return rows.map((row) => Number(row.cdv_donvi));
  },

  /** Ghi **một lượt** dùng dịch vụ; PK 4 cột chặn trùng lượt (`DVCI-02`). */
  insertLuot: async (client, { hdksMa, dvksMa, ngay, donVi, ghiChu, ksMa }) => {
    const { rows } = await client.query(
      `INSERT INTO checkin_dvks (
         hdks_ma, dvks_ma, cdv_ngay, cdv_donvi, cdv_luc, cdv_ghi_chu, cdv_ks_ma
       ) VALUES ($1, $2, $3, $4, now(), $5, $6)
       RETURNING cdv_donvi, cdv_luc, cdv_ghi_chu`,
      [hdksMa, dvksMa, ngay, donVi, ghiChu, ksMa]
    );
    return rows[0];
  },

  /** Số lượt đã dùng hiện tại của một dòng. */
  demLuot: async (client, { hdksMa, dvksMa, ngay }) => {
    const { rows } = await client.query(
      `SELECT count(*)::int AS da_dung
         FROM checkin_dvks
        WHERE hdks_ma = $1 AND dvks_ma = $2 AND cdv_ngay = $3`,
      [hdksMa, dvksMa, ngay]
    );
    return rows[0]?.da_dung ?? 0;
  },

  /** Số lượt đã bán của một dòng; `null` khi dòng không tồn tại. */
  getSoLuot: async (client, { hdksMa, dvksMa, ngay }) => {
    const { rows } = await client.query(
      `SELECT c.cthd_dvks_soluong::int AS so_luot
         FROM chitiethd_dvks c
        WHERE c.hdks_ma = $1 AND c.dvks_ma = $2 AND c.cthd_dvks_ngay = $3`,
      [hdksMa, dvksMa, ngay]
    );
    return rows[0]?.so_luot ?? null;
  },

  /**
   * Huỷ **một lượt** đã nhận nhầm: xoá cứng dòng `checkin_dvks` (`DVCI-09`).
   * Điều kiện `h.ks_ma = $5` bảo đảm đơn thuộc đúng khách sạn trong token.
   */
  xoaLuot: async (client, { hdksMa, dvksMa, ngay, donVi, ksMa }) => {
    const { rows } = await client.query(
      `DELETE FROM checkin_dvks k
        USING hoadonkhachsan h
        WHERE k.hdks_ma = $1
          AND k.dvks_ma = $2
          AND k.cdv_ngay = $3
          AND k.cdv_donvi = $4
          AND h.hdks_ma = k.hdks_ma
          AND h.ks_ma = $5
        RETURNING k.dvks_ma, k.cdv_ngay, k.cdv_donvi`,
      [hdksMa, dvksMa, ngay, donVi, ksMa]
    );
    return rows[0] || null;
  },
};

module.exports = CheckinDvksModel;
