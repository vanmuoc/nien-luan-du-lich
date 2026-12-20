// src/models/khachsan/checkinKSModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');
const {
  TRANG_THAI_SUAT,
  CI_QUA_GIO_PHUT,
} = require('../../shared/constants/checkin');
const {
  TTD_DA_DAT,
  TTD_DA_HUY,
  GHI_CHU_HE_THONG_TTD03,
  TT_CHUA_THANH_TOAN,
  TT_DA_THANH_TOAN,
  TT_HOAN_TIEN,
} = require('../../shared/constants/thanhToan');

/**
 * Đọc/ghi dữ liệu màn "Lễ tân - nhận phòng / trả phòng"
 * (UC-KS-CHECKIN-01, UC-KS-TRAPHONG-01, §7.19).
 * Chỉ SQL + map row (BE-MD-01). Quyết định trạng thái suất nằm **trong SQL** để lọc,
 * sắp xếp và phân trang phía server dùng đúng một nguồn (CI-06, CI-17).
 *
 * Tham số cố định của `CTE_SUAT`: `$1` = `ks_ma`, `$2` = ngày xem (`date`),
 * `$3` = giờ server (`timestamp`), `$4` = `kg_ma` (có thể NULL), `$5` = trạng thái suất
 * (có thể NULL), `$6` = mẫu tìm kiếm `%...%` (có thể NULL), `$7` = số phút quá giờ nhận,
 * `$8` = chỉ lấy suất trễ giờ trả (`boolean`, có thể NULL).
 *
 * Một **suất** = `(hdks_ma, pdd_donvi)` = một phòng vật lý giữ nguyên cho mọi ngày và
 * khung giờ của đơn (TON-04, TON-06). Danh sách của ngày `X` gồm khung giờ ngày `X` và
 * khung giờ qua đêm, đã nhận phòng và chưa tới giờ trả (CI-08).
 */
const CTE_SUAT = `
WITH dong AS (
  SELECT d.hdks_ma,
         d.pdd_donvi,
         d.phong_ma,
         d.kg_ma,
         d.pdd_ngay,
         p.phong_so,
         p.phong_succhua,
         COALESCE(dai.phong_ten, p.phong_ten) AS ban_ten,
         kg.kg_ten,
         kg.kg_checkin,
         kg.kg_checkout,
         h.hdks_tenkhach,
         h.hdks_sdt,
         h.hdks_trangthai_tt,
         h.hdks_hanthanhtoan,
         h.hdks_thoidiemlaphd,
         COALESCE(tt.ttd_ma, '${TTD_DA_DAT}') AS ttd_ma,
         c.cki_luc,
         c.cki_so_khach,
         c.cki_ghi_chu,
         c.cko_luc,
         c.cko_ghi_chu,
         kk.khach_dai_dien,
         kk.so_khach_khai,
         -- Cửa sổ nhận phòng của **cả suất** (CI-30): min giờ vào → max giờ trả trên **mọi** dòng
         -- của suất, không chỉ dòng thuộc ngày đang xem (đơn nhiều đêm vẫn đúng mốc cuối).
         (SELECT min(x.pdd_ngay + kgx.kg_checkin)
            FROM phong_da_dat x
            JOIN phong_khung_gio kgx ON kgx.kg_ma = x.kg_ma
           WHERE x.hdks_ma = d.hdks_ma
             AND x.pdd_donvi = d.pdd_donvi) AS nhan_tu,
         (SELECT max(x.pdd_ngay + kgx.kg_checkout
                     + CASE WHEN kgx.kg_checkout <= kgx.kg_checkin
                            THEN interval '1 day' ELSE interval '0' END)
            FROM phong_da_dat x
            JOIN phong_khung_gio kgx ON kgx.kg_ma = x.kg_ma
           WHERE x.hdks_ma = d.hdks_ma
             AND x.pdd_donvi = d.pdd_donvi) AS nhan_den
    FROM phong_da_dat d
    JOIN phong p ON p.phong_ma = d.phong_ma
    LEFT JOIN LATERAL (
      SELECT p2.phong_ten
        FROM phong p2
       WHERE p2.is_dai_dien IS TRUE
         AND p.nhom_phong_ma IS NOT NULL
         AND p2.nhom_phong_ma = p.nhom_phong_ma
       LIMIT 1
    ) dai ON TRUE
    JOIN phong_khung_gio kg ON kg.kg_ma = d.kg_ma
    JOIN hoadonkhachsan h ON h.hdks_ma = d.hdks_ma
    LEFT JOIN checkin_hdks c
      ON c.hdks_ma = d.hdks_ma AND c.pdd_donvi = d.pdd_donvi
    LEFT JOIN LATERAL (
      SELECT ct.ttd_ma
        FROM chitiettrangthai_hdks ct
       WHERE ct.hdks_ma = h.hdks_ma
       ORDER BY ct.cttt_hdks_thoidiem DESC, ct.ttd_ma DESC
       LIMIT 1
    ) tt ON TRUE
    LEFT JOIN LATERAL (
      SELECT (array_agg(k.ckk_hoten ORDER BY k.ckk_stt))[1] AS khach_dai_dien,
             count(*)::int AS so_khach_khai
        FROM checkin_khach k
       WHERE k.hdks_ma = d.hdks_ma
         AND k.pdd_donvi = d.pdd_donvi
    ) kk ON TRUE
   WHERE h.ks_ma = $1
     AND d.pdd_ngay IN ($2::date, $2::date - 1)
     AND h.hdks_trangthai_tt <> '${TT_HOAN_TIEN}'
     AND h.hdks_trangthai_tt <> '${TT_CHUA_THANH_TOAN}'
     AND COALESCE(tt.ttd_ma, '${TTD_DA_DAT}') <> '${TTD_DA_HUY}'
     AND (
       d.pdd_ngay = $2::date
       OR (
         kg.kg_checkout <= kg.kg_checkin
         AND c.hdks_ma IS NOT NULL
         AND ($2::date + kg.kg_checkout) > $3::timestamp
       )
     )
),
suat AS (
  SELECT dong.hdks_ma,
         dong.pdd_donvi,
         min(dong.phong_ma) AS phong_ma,
         max(dong.phong_so) AS phong_so,
         max(dong.phong_succhua) AS phong_succhua,
         max(dong.ban_ten) AS ban_ten,
         max(dong.hdks_tenkhach) AS hdks_tenkhach,
         max(dong.hdks_sdt) AS hdks_sdt,
         max(dong.hdks_trangthai_tt) AS hdks_trangthai_tt,
         max(dong.hdks_hanthanhtoan) AS hdks_hanthanhtoan,
         min(dong.hdks_thoidiemlaphd) AS hdks_thoidiemlaphd,
         min(dong.cki_luc) AS cki_luc,
         max(dong.cki_so_khach) AS cki_so_khach,
         max(dong.cki_ghi_chu) AS cki_ghi_chu,
         min(dong.cko_luc) AS cko_luc,
         max(dong.cko_ghi_chu) AS cko_ghi_chu,
         max(dong.khach_dai_dien) AS khach_dai_dien,
         max(dong.so_khach_khai) AS so_khach_khai,
         -- Giống nhau ở mọi dòng của suất; gom bằng max cho hợp lệ GROUP BY.
         max(dong.nhan_tu) AS nhan_tu,
         max(dong.nhan_den) AS nhan_den,
         bool_or(dong.pdd_ngay = $2::date) AS co_hom_nay,
         min(dong.pdd_ngay + dong.kg_checkin) AS bat_dau,
         max(dong.pdd_ngay + dong.kg_checkout
             + CASE WHEN dong.kg_checkout <= dong.kg_checkin
                    THEN interval '1 day' ELSE interval '0' END) AS gio_tra,
         json_agg(
           json_build_object(
             'kg_ma', dong.kg_ma,
             'kg_ten', dong.kg_ten,
             'ngay', to_char(dong.pdd_ngay, 'YYYY-MM-DD'),
             'gio_vao', to_char(dong.kg_checkin, 'HH24:MI'),
             'gio_ra', to_char(dong.kg_checkout, 'HH24:MI'),
             'qua_dem', (dong.kg_checkout <= dong.kg_checkin)
           )
           ORDER BY dong.pdd_ngay, dong.kg_checkin
         ) AS khung_gio
    FROM dong
   GROUP BY dong.hdks_ma, dong.pdd_donvi
),
xep AS (
  SELECT s.*,
         CASE
           WHEN s.cko_luc IS NOT NULL THEN '${TRANG_THAI_SUAT.DA_TRA}'
           WHEN s.cki_luc IS NOT NULL THEN '${TRANG_THAI_SUAT.DANG_O}'
           WHEN s.hdks_trangthai_tt <> '${TT_DA_THANH_TOAN}' THEN '${TRANG_THAI_SUAT.GIU_CHO}'
           WHEN s.bat_dau IS NOT NULL
                AND s.bat_dau + make_interval(mins => $7::int) < $3::timestamp
             THEN '${TRANG_THAI_SUAT.QUA_GIO}'
           ELSE '${TRANG_THAI_SUAT.CHO_NHAN}'
         END AS trang_thai,
         CASE
           WHEN s.cko_luc IS NOT NULL OR s.cki_luc IS NULL OR s.gio_tra IS NULL THEN 0
           WHEN s.gio_tra < $3::timestamp
             THEN GREATEST(
                    1,
                    floor(extract(epoch FROM ($3::timestamp - s.gio_tra)) / 60)::int
                  )
           ELSE 0
         END AS tre_gio
    FROM suat s
)`;

/** Mệnh đề lọc dùng chung cho danh sách / đếm / tổng quan (giữ nguyên vị trí `$4..$8`). */
const LOC_SUAT = `
WHERE ($4::varchar IS NULL OR EXISTS (
         SELECT 1 FROM phong_da_dat e
          WHERE e.hdks_ma = x.hdks_ma
            AND e.pdd_donvi = x.pdd_donvi
            AND e.kg_ma = $4::varchar
            AND e.pdd_ngay = $2::date))
  AND ($5::varchar IS NULL OR x.trang_thai = $5::varchar)
  AND ($8::boolean IS NOT TRUE OR x.tre_gio > 0)
  AND ($6::varchar IS NULL
       OR x.hdks_ma ILIKE $6::varchar
       OR x.hdks_tenkhach ILIKE $6::varchar
       OR x.hdks_sdt ILIKE $6::varchar
       OR x.phong_so ILIKE $6::varchar
       OR x.ban_ten ILIKE $6::varchar)`;

/** Tham số gốc của `CTE_SUAT` theo đúng thứ tự `$1..$8`. */
function thamSoGoc(ksMa, query) {
  return [
    ksMa,
    query.ngay,
    query.bayGio,
    query.kg_ma || null,
    query.trang_thai || null,
    likePattern(query.q),
    CI_QUA_GIO_PHUT,
    query.tre_gio === true,
  ];
}

const KHACH_COLS = `hdks_ma, pdd_donvi, ckk_stt, ckk_hoten, ckk_loaigiayto,
         ckk_sogiayto, to_char(ckk_ngaysinh, 'YYYY-MM-DD') AS ckk_ngaysinh,
         ckk_gioitinh, ckk_quoctich, ckk_quequan, ckk_thuongtru`;

const CheckinKSModel = {
  /**
   * Một trang suất phòng của ngày đang xem (phân trang **phía server** - FE-PAG-01..04).
   * @param {string} ksMa
   * @param {object} query kết quả `validateLeTanQuery` + `bayGio`
   */
  getSuatPage: async (ksMa, query) => {
    const params = thamSoGoc(ksMa, query);
    params.push(query.limit);
    const limitIndex = params.length;
    params.push(query.offset);
    const offsetIndex = params.length;

    const { rows } = await db.query(
      `${CTE_SUAT}
       SELECT x.*
         FROM xep x
         ${LOC_SUAT}
        ORDER BY CASE x.trang_thai
                   WHEN '${TRANG_THAI_SUAT.QUA_GIO}' THEN 1
                   WHEN '${TRANG_THAI_SUAT.CHO_NHAN}' THEN 2
                   WHEN '${TRANG_THAI_SUAT.GIU_CHO}' THEN 3
                   WHEN '${TRANG_THAI_SUAT.DANG_O}' THEN 4
                   ELSE 5
                 END,
                 x.bat_dau NULLS LAST,
                 x.phong_so,
                 x.hdks_ma,
                 x.pdd_donvi
        LIMIT $${limitIndex} OFFSET $${offsetIndex}`,
      params
    );
    return rows;
  },

  /** Tổng số suất sau bộ lọc (cho `meta.total`). */
  countSuat: async (ksMa, query) => {
    const params = thamSoGoc(ksMa, query);
    const { rows } = await db.query(
      `${CTE_SUAT}
       SELECT COUNT(*)::int AS total FROM xep x ${LOC_SUAT}`,
      params
    );
    return rows[0]?.total ?? 0;
  },

  /**
   * Thẻ tổng quan trên **toàn bộ** suất sau bộ lọc (không chỉ trang hiện tại - TON-15).
   * `tong_khach` cộng số khách thực tế của suất **đã nhận phòng**, kể cả suất đã trả phòng.
   * `tre_gio` đếm suất còn đang ở mà đã quá giờ trả (CI-18).
   */
  getTongQuan: async (ksMa, query) => {
    const params = thamSoGoc(ksMa, query);
    const { rows } = await db.query(
      `${CTE_SUAT}
       SELECT COUNT(*)::int AS tong_suat,
              (COUNT(*) FILTER (WHERE x.trang_thai = '${TRANG_THAI_SUAT.DANG_O}'))::int AS da_nhan,
              (COUNT(*) FILTER (WHERE x.trang_thai = '${TRANG_THAI_SUAT.CHO_NHAN}'))::int AS cho_nhan,
              (COUNT(*) FILTER (WHERE x.trang_thai = '${TRANG_THAI_SUAT.QUA_GIO}'))::int AS qua_gio,
              (COUNT(*) FILTER (WHERE x.trang_thai = '${TRANG_THAI_SUAT.GIU_CHO}'))::int AS giu_cho,
              (COUNT(*) FILTER (WHERE x.trang_thai = '${TRANG_THAI_SUAT.DA_TRA}'))::int AS da_tra,
              (COUNT(*) FILTER (WHERE x.tre_gio > 0))::int AS tre_gio,
              (COALESCE(SUM(x.cki_so_khach) FILTER (
                 WHERE x.trang_thai IN ('${TRANG_THAI_SUAT.DANG_O}', '${TRANG_THAI_SUAT.DA_TRA}')
               ), 0))::int AS tong_khach
         FROM xep x
         ${LOC_SUAT}`,
      params
    );

    const tong = rows[0] || {};
    return {
      tong_suat: tong.tong_suat ?? 0,
      da_nhan: tong.da_nhan ?? 0,
      cho_nhan: tong.cho_nhan ?? 0,
      qua_gio: tong.qua_gio ?? 0,
      giu_cho: tong.giu_cho ?? 0,
      da_tra: tong.da_tra ?? 0,
      tre_gio: tong.tre_gio ?? 0,
      tong_khach: tong.tong_khach ?? 0,
    };
  },

  /** Khung giờ của khách sạn (nguồn cho bộ lọc và nhãn cột). */
  getKhungGio: async (ksMa) => {
    const { rows } = await db.query(
      `SELECT kg_ma, kg_ten,
              TO_CHAR(kg_checkin, 'HH24:MI') AS gio_vao,
              TO_CHAR(kg_checkout, 'HH24:MI') AS gio_ra,
              kg_checkin, kg_checkout
         FROM phong_khung_gio
        WHERE ks_ma = $1
        ORDER BY kg_checkin NULLS LAST, kg_ma
        LIMIT 100`,
      [ksMa]
    );
    return rows;
  },

  /**
   * Khoá đơn để kiểm tra + ghi trong **một transaction** (BE-SQL-05).
   * Trả `ks_ma`, trạng thái tiền và trạng thái đơn mới nhất.
   */
  khoaDon: async (client, hdksMa) => {
    const { rows } = await client.query(
      `SELECT h.hdks_ma, h.ks_ma, h.hdks_trangthai_tt, h.hdks_tenkhach,
              COALESCE((
                SELECT ct.ttd_ma
                  FROM chitiettrangthai_hdks ct
                 WHERE ct.hdks_ma = h.hdks_ma
                 ORDER BY ct.cttt_hdks_thoidiem DESC, ct.ttd_ma DESC
                 LIMIT 1
              ), '${TTD_DA_DAT}') AS ttd_ma
         FROM hoadonkhachsan h
        WHERE h.hdks_ma = $1
        FOR UPDATE`,
      [hdksMa]
    );
    return rows[0] || null;
  },

  /** Các suất của đơn kèm khung giờ (để biết suất nào có phòng vật lý và giờ để kiểm trùng). */
  getSuatCuaDon: async (client, hdksMa) => {
    const { rows } = await client.query(
      `SELECT d.pdd_donvi, d.phong_ma, p.phong_so, p.phong_succhua,
              d.kg_ma, d.pdd_ngay,
              kg.kg_checkin, kg.kg_checkout
         FROM phong_da_dat d
         JOIN phong p ON p.phong_ma = d.phong_ma
         JOIN phong_khung_gio kg ON kg.kg_ma = d.kg_ma
        WHERE d.hdks_ma = $1
        ORDER BY d.pdd_donvi, d.pdd_ngay, kg.kg_checkin
        LIMIT 500`,
      [hdksMa]
    );
    return rows;
  },

  /** Các suất của đơn đã nhận phòng (kèm trả phòng nếu có). */
  getCheckinCuaDon: async (client, hdksMa) => {
    const { rows } = await client.query(
      `SELECT hdks_ma, pdd_donvi, cki_luc, cki_so_khach, cki_ghi_chu,
              cko_luc, cko_ghi_chu
         FROM checkin_hdks
        WHERE hdks_ma = $1
        ORDER BY pdd_donvi
        LIMIT 100`,
      [hdksMa]
    );
    return rows;
  },

  /** Khách lưu trú của **mọi suất** trong đơn, sắp theo suất rồi thứ tự khai (CI-21). */
  getKhachCuaDon: async (client, hdksMa) => {
    const { rows } = await client.query(
      `SELECT ${KHACH_COLS}
         FROM checkin_khach
        WHERE hdks_ma = $1
        ORDER BY pdd_donvi, ckk_stt
        LIMIT 500`,
      [hdksMa]
    );
    return rows;
  },

  /** Dòng nhận phòng của **một suất**, khoá để trả phòng / sửa khách (CI-13, CI-24). */
  getCheckinCuaSuat: async (client, hdksMa, donVi) => {
    const { rows } = await client.query(
      `SELECT hdks_ma, pdd_donvi, cki_luc, cki_so_khach, cki_ghi_chu, cko_luc
         FROM checkin_hdks
        WHERE hdks_ma = $1 AND pdd_donvi = $2
        FOR UPDATE`,
      [hdksMa, donVi]
    );
    return rows[0] || null;
  },

  /**
   * Số **suất** của đơn chưa trả phòng, tính cả suất chưa nhận phòng.
   *
   * Một suất = một `pdd_donvi` (có thể trải nhiều dòng `phong_da_dat`), nên phải đếm
   * `DISTINCT`. Suất chưa nhận không có dòng `checkin_hdks` ⇒ `cko_luc IS NULL` qua LEFT
   * JOIN, đúng nghĩa "chưa trả" (`DH-03`).
   */
  demSuatChuaTra: async (client, hdksMa) => {
    const { rows } = await client.query(
      `SELECT COUNT(DISTINCT d.pdd_donvi)::int AS con_lai
         FROM phong_da_dat d
         LEFT JOIN checkin_hdks c
                ON c.hdks_ma = d.hdks_ma AND c.pdd_donvi = d.pdd_donvi
        WHERE d.hdks_ma = $1 AND c.cko_luc IS NULL`,
      [hdksMa]
    );
    return rows[0].con_lai;
  },

  /**
   * Ghi mốc trạng thái do **hệ thống** tạo (hiện chỉ dùng cho `TTD03 Hoàn thành`, `DH-03`).
   *
   * `WHERE EXISTS` giữ cho luồng trả phòng không gãy nếu danh mục `trangthaidon` không còn
   * mã đó (admin xoá ở màn quản trị ⇒ FK sẽ chặn INSERT). Trả `null` khi bỏ qua.
   */
  insertTrangThaiHeThong: async (client, { hdksMa, ttdMa, ghiChu }) => {
    const { rows } = await client.query(
      `INSERT INTO chitiettrangthai_hdks (hdks_ma, ttd_ma, cttt_hdks_thoidiem, cttt_hdks_ghichu)
       SELECT $1::varchar, $2::varchar, now(), $3::varchar
        WHERE EXISTS (SELECT 1 FROM trangthaidon WHERE ttd_ma = $2::varchar)
       RETURNING ttd_ma, cttt_hdks_thoidiem`,
      [hdksMa, ttdMa, ghiChu]
    );
    return rows[0] || null;
  },

  /**
   * Xoá mốc do hệ thống ghi khi đơn **rời** khỏi trạng thái đó (huỷ trả phòng — `DH-05`).
   * Chỉ xoá dòng có ghi chú bắt đầu bằng `GHI_CHU_HE_THONG_TTD03`, giữ mốc người dùng nhập.
   */
  xoaTrangThaiHeThong: async (client, hdksMa, ttdMa) => {
    const { rowCount } = await client.query(
      `DELETE FROM chitiettrangthai_hdks
        WHERE hdks_ma = $1
          AND ttd_ma = $2
          AND cttt_hdks_ghichu LIKE $3`,
      [hdksMa, ttdMa, `${GHI_CHU_HE_THONG_TTD03}%`]
    );
    return rowCount;
  },

  /**
   * Suất của **đơn khác** đang chiếm cùng phòng vật lý với giờ chồng lấn (CI-05).
   * Khoảng so sánh là nửa mở `[checkin, checkout)`, có xử lý khung qua đêm (TON-08).
   * Trả kèm trạng thái của đơn kia để service chỉ chặn đơn đã thanh toán, chưa huỷ.
   *
   * @returns {Promise<Array<{pdd_donvi:number, hdks_khac:string, vao_khac:string,
   *   ra_khac:string, hdks_trangthai_tt:string, ttd_khac:string}>>}
   */
  getSuatTrungPhong: async (client, hdksMa) => {
    const { rows } = await client.query(
      `SELECT a.pdd_donvi,
              b.hdks_ma AS hdks_khac,
              TO_CHAR(kb.kg_checkin, 'HH24:MI') AS vao_khac,
              TO_CHAR(kb.kg_checkout, 'HH24:MI') AS ra_khac,
              h.hdks_trangthai_tt,
              COALESCE((
                SELECT ct.ttd_ma
                  FROM chitiettrangthai_hdks ct
                 WHERE ct.hdks_ma = b.hdks_ma
                 ORDER BY ct.cttt_hdks_thoidiem DESC, ct.ttd_ma DESC
                 LIMIT 1
              ), '${TTD_DA_DAT}') AS ttd_khac
         FROM phong_da_dat a
         JOIN phong_khung_gio ka ON ka.kg_ma = a.kg_ma
         JOIN phong_da_dat b
           ON b.phong_ma = a.phong_ma
          AND b.hdks_ma <> a.hdks_ma
          AND b.pdd_ngay BETWEEN a.pdd_ngay - 1 AND a.pdd_ngay + 1
         JOIN phong_khung_gio kb ON kb.kg_ma = b.kg_ma
         JOIN hoadonkhachsan h ON h.hdks_ma = b.hdks_ma
        WHERE a.hdks_ma = $1
          AND (a.pdd_ngay + ka.kg_checkin)
              < (b.pdd_ngay + kb.kg_checkout
                 + CASE WHEN kb.kg_checkout <= kb.kg_checkin
                        THEN interval '1 day' ELSE interval '0' END)
          AND (b.pdd_ngay + kb.kg_checkin)
              < (a.pdd_ngay + ka.kg_checkout
                 + CASE WHEN ka.kg_checkout <= ka.kg_checkin
                        THEN interval '1 day' ELSE interval '0' END)
        LIMIT 200`,
      [hdksMa]
    );
    return rows;
  },

  /**
   * Ghi nhận phòng cho từng suất kèm **toàn bộ khách lưu trú** (đã kiểm ở service,
   * cùng transaction): một khách lỗi ⇒ không ghi gì (CI-11, CI-23).
   * `cki_so_khach` do server đặt = số khách đã khai (CI-21).
   */
  insertNhieu: async (client, { hdksMa, ksMa, suat, ghiChu }) => {
    for (const item of suat) {
      await client.query(
        `INSERT INTO checkin_hdks (hdks_ma, pdd_donvi, cki_luc, cki_so_khach, cki_ghi_chu, cki_ks_ma)
         VALUES ($1, $2, now(), $3, $4, $5)`,
        [hdksMa, item.donVi, item.khach.length, ghiChu, ksMa]
      );
      await CheckinKSModel.insertKhach(client, hdksMa, item.donVi, item.khach);
    }
  },

  /** Ghi khách của **một suất**, `ckk_stt` đánh lại từ 1 theo đúng thứ tự gửi lên. */
  insertKhach: async (client, hdksMa, donVi, khach = []) => {
    for (let index = 0; index < khach.length; index += 1) {
      const nguoi = khach[index];
      await client.query(
        `INSERT INTO checkin_khach (
           hdks_ma, pdd_donvi, ckk_stt, ckk_hoten, ckk_loaigiayto, ckk_sogiayto,
           ckk_ngaysinh, ckk_gioitinh, ckk_quoctich, ckk_quequan, ckk_thuongtru
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          hdksMa,
          donVi,
          index + 1,
          nguoi.hoTen,
          nguoi.loaiGiayTo,
          nguoi.soGiayTo,
          nguoi.ngaySinh,
          nguoi.gioiTinh,
          nguoi.quocTich,
          nguoi.queQuan,
          nguoi.thuongTru,
        ]
      );
    }
  },

  /** Xoá mọi khách của một suất (dùng khi sửa danh sách — thay toàn bộ, CI-24). */
  xoaKhachCuaSuat: async (client, hdksMa, donVi) => {
    await client.query(
      `DELETE FROM checkin_khach WHERE hdks_ma = $1 AND pdd_donvi = $2`,
      [hdksMa, donVi]
    );
  },

  /**
   * Thay **toàn bộ** danh sách khách của một suất đang ở và đồng bộ `cki_so_khach`
   * trong cùng transaction (CI-24).
   */
  thayKhach: async (client, { hdksMa, donVi, khach }) => {
    await CheckinKSModel.xoaKhachCuaSuat(client, hdksMa, donVi);
    await CheckinKSModel.insertKhach(client, hdksMa, donVi, khach);

    const { rows } = await client.query(
      `UPDATE checkin_hdks
          SET cki_so_khach = $3, cki_capnhat = now()
        WHERE hdks_ma = $1 AND pdd_donvi = $2
        RETURNING pdd_donvi, cki_so_khach, cki_capnhat`,
      [hdksMa, donVi, khach.length]
    );
    return rows[0] || null;
  },

  /**
   * Ghi giờ trả phòng (giờ **server**) cho các suất đã nhận, chưa trả (CI-14).
   * Chỉ cập nhật khi `cko_luc IS NULL` để không ghi đè lần trả trước.
   */
  updateCheckout: async (client, { hdksMa, ksMa, suat, ghiChu }) => {
    const daGhi = [];
    for (const item of suat) {
      const { rows } = await client.query(
        `UPDATE checkin_hdks
            SET cko_luc = now(), cko_ghi_chu = $3, cko_ks_ma = $4
          WHERE hdks_ma = $1 AND pdd_donvi = $2 AND cko_luc IS NULL
          RETURNING pdd_donvi, cko_luc, cko_ghi_chu`,
        [hdksMa, item.donVi, ghiChu, ksMa]
      );
      if (rows[0]) daGhi.push(rows[0]);
    }
    return daGhi;
  },

  /**
   * Huỷ trả phòng một suất: đưa 3 cột `cko_*` về `NULL`, **giữ** dòng nhận phòng (CI-19).
   * Điều kiện `h.ks_ma = $3` bảo đảm đơn thuộc đúng khách sạn trong token (BE-AUTH-10).
   */
  xoaCheckout: async (client, hdksMa, donVi, ksMa) => {
    const { rows } = await client.query(
      `UPDATE checkin_hdks c
          SET cko_luc = NULL, cko_ghi_chu = NULL, cko_ks_ma = NULL
         FROM hoadonkhachsan h
        WHERE c.hdks_ma = $1
          AND c.pdd_donvi = $2
          AND h.hdks_ma = c.hdks_ma
          AND h.ks_ma = $3
          AND c.cko_luc IS NOT NULL
        RETURNING c.hdks_ma, c.pdd_donvi`,
      [hdksMa, donVi, ksMa]
    );
    return rows[0] || null;
  },

  /**
   * Suất này đã có nhận xét phòng chưa — để chặn huỷ trả phòng (CI-19).
   *
   * `danhgiaphong.phong_ma` là **phòng bán được** (đại diện nhóm hoặc phòng độc lập),
   * còn `phong_da_dat` giữ **phòng vật lý** (phòng con của nhóm). Phải mở rộng phòng bán
   * về mọi phòng vật lý của cùng nhóm rồi mới so với suất, nếu không sẽ bỏ sót nhận xét.
   */
  coDanhGiaPhongCuaSuat: async (client, hdksMa, donVi) => {
    const { rows } = await client.query(
      `SELECT 1
         FROM danhgiaphong dg
         JOIN phong b ON b.phong_ma = dg.phong_ma
         JOIN phong v
           ON (b.is_dai_dien IS TRUE
               AND b.nhom_phong_ma IS NOT NULL
               AND v.nhom_phong_ma = b.nhom_phong_ma
               AND v.is_dai_dien IS NOT TRUE)
           OR (b.is_dai_dien IS NOT TRUE AND v.phong_ma = b.phong_ma)
         JOIN phong_da_dat d
           ON d.hdks_ma = dg.hdks_ma AND d.phong_ma = v.phong_ma
        WHERE dg.hdks_ma = $1 AND d.pdd_donvi = $2
        LIMIT 1`,
      [hdksMa, donVi]
    );
    return rows.length > 0;
  },

  /**
   * Huỷ nhận phòng một suất. Điều kiện `h.ks_ma = $3` bảo đảm đơn thuộc đúng khách sạn
   * trong token (BE-AUTH-10); suất của khách sạn khác coi như không tồn tại.
   * Khách lưu trú bị xoá theo FK `ON DELETE CASCADE` (CI-23).
   */
  xoaCheckin: async (client, hdksMa, donVi, ksMa) => {
    const { rows } = await client.query(
      `DELETE FROM checkin_hdks c
        USING hoadonkhachsan h
        WHERE c.hdks_ma = $1
          AND c.pdd_donvi = $2
          AND h.hdks_ma = c.hdks_ma
          AND h.ks_ma = $3
        RETURNING c.hdks_ma, c.pdd_donvi, c.cki_luc, c.cki_so_khach`,
      [hdksMa, donVi, ksMa]
    );
    return rows[0] || null;
  },
};

module.exports = CheckinKSModel;
