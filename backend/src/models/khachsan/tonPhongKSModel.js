// src/models/khachsan/tonPhongKSModel.js
const db = require('../../config/db');
const { TEN_DOT_MAC_DINH } = require('../../shared/constants/giaPhong');
const { TT_DA_THANH_TOAN } = require('../../shared/constants/traCuuPhong');
const { TTDP_DA_DUYET } = require('../../shared/utils/phongCongKhai');
const { likePattern } = require('../../shared/utils/search');

/**
 * Đọc dữ liệu màn "Tra cứu phòng trống" của khách sạn (UC-KS-TRACUU-01).
 * Chỉ SQL + map row (BE-MD-01); quyết định trạng thái ô nằm ở `shared/utils/tonPhong.js`
 * (`trangThaiO`) để màn tra cứu và luồng đặt phòng dùng chung một quy tắc (TON-13).
 *
 * `CTE_PHONG` dựng danh sách **phòng vật lý** của khách sạn kèm các cờ dùng cho bộ lọc và
 * thẻ tổng quan. Tất cả truy vấn danh sách/tổng quan/chi tiết dùng lại CTE này nên không
 * lệch điều kiện giữa ba chỗ (TON-15).
 *
 * Tham số cố định của CTE: `$1` = `ks_ma`, `$2` = ngày xem (`date`), `$3` = tên đợt giá
 * mặc định, `$4` = trạng thái duyệt đã duyệt (`TTDP03`).
 */
const CTE_PHONG = `
WITH phong_ks AS (
  SELECT p.phong_ma, p.phong_ten, p.phong_so, p.phong_succhua,
         p.tang_stt, p.dmp_ma, p.nhom_phong_ma,
         t.tang_ten, k.khu_ma, k.khu_ten
    FROM phong p
    JOIN tang t ON t.tang_stt = p.tang_stt
    JOIN khu k ON k.khu_ma = t.khu_ma
   WHERE k.ks_ma = $1
     AND p.is_dai_dien IS NOT TRUE
),
ban AS (
  SELECT v.phong_ma,
         COALESCE(dai.phong_ma, v.phong_ma) AS ban_ma
    FROM phong_ks v
    LEFT JOIN LATERAL (
      SELECT p2.phong_ma
        FROM phong p2
       WHERE p2.is_dai_dien IS TRUE
         AND v.nhom_phong_ma IS NOT NULL
         AND p2.nhom_phong_ma = v.nhom_phong_ma
       LIMIT 1
    ) dai ON TRUE
),
vat_ly AS (
  SELECT ban.ban_ma, COUNT(*)::int AS so_phong_vat_ly
    FROM ban
   GROUP BY ban.ban_ma
),
gia_chon AS (
  SELECT DISTINCT ON (g.phong_ma, g.kg_ma)
         g.phong_ma AS ban_ma,
         g.kg_ma,
         COALESCE(g.so_luong, 1)::int AS tran
    FROM gia_phong g
   WHERE g.phong_ma IN (SELECT ban_ma FROM vat_ly)
     AND g.gp_ten_dot = $3
     AND g.gp_giathue > 0
     AND (g.gp_ngaybatdau IS NULL OR g.gp_ngaybatdau <= $2::date)
     AND (g.gp_ngayketthuc IS NULL OR g.gp_ngayketthuc >= $2::date)
   ORDER BY g.phong_ma, g.kg_ma,
            COALESCE(g.gp_ngaybatdau, DATE '0001-01-01') DESC,
            g.gp_id DESC
),
duyet AS (
  SELECT p.phong_ma,
         (SELECT c.ttdp_ma
            FROM chi_tiet_tt_duyet_phong c
           WHERE c.phong_ma = p.phong_ma
           ORDER BY c.thoigian DESC, c.id DESC
           LIMIT 1) = $4 AS da_duyet
    FROM phong p
   WHERE p.phong_ma IN (SELECT ban_ma FROM vat_ly)
),
o_ban_duoc AS (
  SELECT gc.ban_ma, gc.kg_ma
    FROM gia_chon gc
    JOIN vat_ly vl ON vl.ban_ma = gc.ban_ma
   WHERE gc.tran >= 1
     AND gc.tran <= vl.so_phong_vat_ly
),
phong_loc AS (
  SELECT p.phong_ma, p.phong_ten, p.phong_so, p.phong_succhua,
         p.tang_stt, p.tang_ten, p.khu_ma, p.khu_ten, p.dmp_ma,
         ban.ban_ma,
         pb.phong_ten AS ban_ten,
         vl.so_phong_vat_ly,
         COALESCE(duyet.da_duyet, FALSE) AS da_duyet,
         EXISTS (SELECT 1 FROM gia_chon gc
                  WHERE gc.ban_ma = ban.ban_ma
                    AND gc.tran > vl.so_phong_vat_ly) AS loi_cau_hinh,
         EXISTS (SELECT 1 FROM o_ban_duoc ob
                  WHERE ob.ban_ma = ban.ban_ma) AS co_ban_duoc,
         EXISTS (SELECT 1 FROM o_ban_duoc ob
                  WHERE ob.ban_ma = ban.ban_ma
                    AND COALESCE(duyet.da_duyet, FALSE)
                    AND NOT EXISTS (SELECT 1 FROM phong_da_dat d
                                     WHERE d.phong_ma = p.phong_ma
                                       AND d.kg_ma = ob.kg_ma
                                       AND d.pdd_ngay = $2::date)) AS co_trong,
         EXISTS (SELECT 1 FROM phong_da_dat d
                   JOIN hoadonkhachsan h ON h.hdks_ma = d.hdks_ma
                  WHERE d.phong_ma = p.phong_ma
                    AND d.pdd_ngay = $2::date
                    AND h.hdks_trangthai_tt = '${TT_DA_THANH_TOAN}') AS co_da_ban,
         EXISTS (SELECT 1 FROM phong_da_dat d
                   JOIN hoadonkhachsan h ON h.hdks_ma = d.hdks_ma
                  WHERE d.phong_ma = p.phong_ma
                    AND d.pdd_ngay = $2::date
                    AND h.hdks_trangthai_tt <> '${TT_DA_THANH_TOAN}') AS co_giu_cho
    FROM phong_ks p
    JOIN ban ON ban.phong_ma = p.phong_ma
    JOIN vat_ly vl ON vl.ban_ma = ban.ban_ma
    JOIN phong pb ON pb.phong_ma = ban.ban_ma
    LEFT JOIN duyet ON duyet.phong_ma = ban.ban_ma
)`;

/** Tham số gốc của CTE (4 phần tử đầu), tách ra để mọi hàm dùng đúng thứ tự. */
const thamSoGoc = (ksMa, ngay) => [
  ksMa,
  ngay,
  TEN_DOT_MAC_DINH,
  TTDP_DA_DUYET,
];

/**
 * WHERE cho danh sách phòng theo bộ lọc; `params` được nối tiếp (đã có 4 tham số gốc).
 * Nhận đúng khoá **snake_case** của `validatedQuery` (§5.1).
 * `chi_con_trong` / `chi_da_duyet` tách riêng vì thẻ tổng quan không áp dụng
 * `chi_con_trong` (TON-15).
 */
function buildWhere(
  { khu_ma: khuMa, tang_stt: tangStt, dmp_ma: dmpMa, q, chi_con_trong: chiConTrong, chi_da_duyet: chiDaDuyet },
  params
) {
  const clauses = [];

  if (khuMa) {
    params.push(khuMa);
    clauses.push(`phong_loc.khu_ma = $${params.length}`);
  }
  if (tangStt) {
    params.push(tangStt);
    clauses.push(`phong_loc.tang_stt = $${params.length}`);
  }
  if (dmpMa) {
    params.push(dmpMa);
    clauses.push(`phong_loc.dmp_ma = $${params.length}`);
  }

  const keyword = likePattern(q);
  if (keyword) {
    params.push(keyword);
    clauses.push(
      `(phong_loc.phong_ten ILIKE $${params.length} OR phong_loc.phong_so ILIKE $${params.length})`
    );
  }

  if (chiConTrong) clauses.push('phong_loc.co_trong');
  if (chiDaDuyet) clauses.push('phong_loc.da_duyet');

  return clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
}

const TonPhongKSModel = {
  /**
   * Danh sách **nhóm phòng** (phòng bán) sau bộ lọc, kèm **số phòng khớp** của từng nhóm.
   * Đây là **đơn vị phân trang** của lưới: trang cắt theo nhóm nên không bao giờ mất dòng
   * phòng vật lý của một nhóm (`TON-29`).
   *
   * `so_phong` = số phòng của nhóm **khớp bộ lọc** (bằng số phòng vật lý khi không lọc).
   * Sắp theo đúng thứ tự dòng của lưới (khu → tầng → số phòng) để trang không đảo thứ tự.
   */
  getNhomLoc: async (ksMa, query) => {
    const params = thamSoGoc(ksMa, query.ngay);
    const where = buildWhere(query, params);

    const { rows } = await db.query(
      `${CTE_PHONG},
       nhom_goc AS (
         SELECT ban_ma, MIN(khu_ten) AS khu_ten, MIN(tang_ten) AS tang_ten,
                MIN(phong_so) AS phong_so
           FROM phong_loc
          GROUP BY ban_ma
       ),
       phong_khop AS (
         SELECT phong_loc.phong_ma, phong_loc.ban_ma
           FROM phong_loc
           ${where}
       )
       SELECT g.ban_ma, COUNT(k.phong_ma)::int AS so_phong
         FROM nhom_goc g
         JOIN phong_khop k ON k.ban_ma = g.ban_ma
        GROUP BY g.ban_ma, g.khu_ten, g.tang_ten, g.phong_so
        ORDER BY g.khu_ten, g.tang_ten, g.phong_so, g.ban_ma`,
      params
    );
    return rows;
  },

  /**
   * **Toàn bộ** phòng vật lý của các nhóm được chọn, kèm cờ `khop_loc` — `TON-29`.
   *
   * Nhóm chỉ cần **một** phòng khớp bộ lọc là vào trang, nhưng trang vẫn hiện **đủ** phòng
   * của nhóm để tiêu đề nhóm ghi đúng “3 phòng · 1 khớp lọc”. `khop_loc = false` cho phòng
   * không khớp bộ lọc hiện tại.
   */
  getPhongCuaNhom: async (ksMa, query, banList = []) => {
    if (!banList.length) return [];

    const params = thamSoGoc(ksMa, query.ngay);
    const where = buildWhere(query, params);
    params.push(banList);
    const banIndex = params.length;

    const { rows } = await db.query(
      `${CTE_PHONG},
       phong_khop AS (
         SELECT phong_loc.phong_ma FROM phong_loc ${where}
       )
       SELECT phong_loc.phong_ma, phong_loc.phong_ten, phong_loc.phong_so,
              phong_loc.phong_succhua, phong_loc.tang_stt, phong_loc.tang_ten,
              phong_loc.khu_ma, phong_loc.khu_ten, phong_loc.dmp_ma,
              phong_loc.ban_ma, phong_loc.ban_ten,
              phong_loc.so_phong_vat_ly, phong_loc.da_duyet, phong_loc.loi_cau_hinh,
              EXISTS (SELECT 1 FROM phong_khop k
                       WHERE k.phong_ma = phong_loc.phong_ma) AS khop_loc
         FROM phong_loc
        WHERE phong_loc.ban_ma = ANY($${banIndex}::varchar[])
        ORDER BY phong_loc.khu_ten, phong_loc.tang_ten, phong_loc.phong_so, phong_loc.phong_ma`,
      params
    );
    return rows;
  },

  /**
   * Thẻ tổng quan trên **toàn bộ** phòng vật lý sau bộ lọc (không phân trang) — TON-15.
   * Mỗi phòng xếp đúng **một** nhóm theo thứ tự `LOI_CAU_HINH` → `DA_BAN` → `GIU_CHO` →
   * `TRONG` → `KHONG_BAN`; phòng lỗi cấu hình không tính vào công suất.
   *
   * Lưu ý: bộ lọc "chỉ hiện còn trống" (`chi_con_trong`) là bộ lọc hiển thị của bảng, nên
   * không áp dụng cho thẻ tổng quan.
   */
  getTongQuan: async (ksMa, query) => {
    const params = thamSoGoc(ksMa, query.ngay);
    const where = buildWhere({ ...query, chi_con_trong: false }, params);

    const { rows } = await db.query(
      `${CTE_PHONG}
       SELECT COUNT(*)::int AS tong_phong,
              (COUNT(*) FILTER (WHERE phong_loc.co_ban_duoc))::int AS phong_ban_duoc,
              (COUNT(*) FILTER (WHERE phong_loc.loi_cau_hinh))::int AS phong_loi_cau_hinh,
              (COUNT(*) FILTER (
                WHERE NOT phong_loc.loi_cau_hinh AND phong_loc.co_da_ban
              ))::int AS phong_da_ban,
              (COUNT(*) FILTER (
                WHERE NOT phong_loc.loi_cau_hinh AND NOT phong_loc.co_da_ban
                  AND phong_loc.co_giu_cho
              ))::int AS phong_giu_cho,
              (COUNT(*) FILTER (
                WHERE NOT phong_loc.loi_cau_hinh AND NOT phong_loc.co_da_ban
                  AND NOT phong_loc.co_giu_cho AND phong_loc.co_trong
              ))::int AS phong_trong,
              (COUNT(*) FILTER (
                WHERE NOT phong_loc.loi_cau_hinh AND NOT phong_loc.co_da_ban
                  AND NOT phong_loc.co_giu_cho AND NOT phong_loc.co_trong
              ))::int AS phong_khong_ban
         FROM phong_loc
         ${where}`,
      params
    );

    const tong = rows[0] || {};
    return {
      tong_phong: tong.tong_phong ?? 0,
      phong_ban_duoc: tong.phong_ban_duoc ?? 0,
      phong_da_ban: tong.phong_da_ban ?? 0,
      phong_giu_cho: tong.phong_giu_cho ?? 0,
      phong_trong: tong.phong_trong ?? 0,
      phong_khong_ban: tong.phong_khong_ban ?? 0,
      phong_loi_cau_hinh: tong.phong_loi_cau_hinh ?? 0,
    };
  },

  /**
   * Cảnh báo cấu hình cho đầu trang (§7 A5, A7):
   * - `nhom_khong_phong`: phòng đại diện không có phòng vật lý nào ⇒ nhóm không hiện trong lưới;
   * - `loi_cau_hinh`: nhóm có trần bảng giá **lớn hơn** số phòng vật lý (ngày đang xem).
   *
   * Chỉ đọc, không sửa gì (TON-19).
   *
   * @param {string} ksMa
   * @param {string} ngay `YYYY-MM-DD`
   * @returns {Promise<Array<{loai:string, ban_ma:string, ban_ten:string, tran:number,
   *   so_phong_vat_ly:number}>>}
   */
  getCanhBao: async (ksMa, ngay) => {
    const { rows } = await db.query(
      `SELECT b.phong_ma AS ban_ma, b.phong_ten AS ban_ten,
              (SELECT COUNT(*)::int
                 FROM phong v
                WHERE v.nhom_phong_ma = b.nhom_phong_ma
                  AND v.is_dai_dien IS NOT TRUE) AS so_phong_vat_ly,
              (SELECT MAX(COALESCE(g.so_luong, 1))::int
                 FROM gia_phong g
                WHERE g.phong_ma = b.phong_ma
                  AND g.gp_ten_dot = $2
                  AND g.gp_giathue > 0
                  AND (g.gp_ngaybatdau IS NULL OR g.gp_ngaybatdau <= $3::date)
                  AND (g.gp_ngayketthuc IS NULL OR g.gp_ngayketthuc >= $3::date)) AS tran
         FROM phong b
         JOIN tang t ON t.tang_stt = b.tang_stt
         JOIN khu k ON k.khu_ma = t.khu_ma
        WHERE k.ks_ma = $1
          AND b.is_dai_dien IS TRUE
        ORDER BY b.phong_ten, b.phong_ma
        LIMIT 200`,
      [ksMa, TEN_DOT_MAC_DINH, ngay]
    );

    const canhBao = [];
    for (const row of rows) {
      const soPhongVatLy = Number(row.so_phong_vat_ly) || 0;
      if (soPhongVatLy === 0) {
        canhBao.push({
          loai: 'nhom_khong_phong',
          ban_ma: row.ban_ma,
          ban_ten: row.ban_ten,
          tran: null,
          so_phong_vat_ly: 0,
        });
        continue;
      }

      const tran = row.tran === null || row.tran === undefined ? null : Number(row.tran);
      if (tran !== null && tran > soPhongVatLy) {
        canhBao.push({
          loai: 'loi_cau_hinh',
          ban_ma: row.ban_ma,
          ban_ten: row.ban_ten,
          tran,
          so_phong_vat_ly: soPhongVatLy,
        });
      }
    }
    return canhBao;
  },

  /** Khung giờ của khách sạn, sắp theo giờ nhận (cột của lưới). */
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

  /** Một khung giờ thuộc đúng khách sạn (không thuộc ⇒ `null` để service trả `404`). */
  getKhungGioTheoMa: async (ksMa, kgMa) => {
    const { rows } = await db.query(
      `SELECT kg_ma, kg_ten,
              TO_CHAR(kg_checkin, 'HH24:MI') AS gio_vao,
              TO_CHAR(kg_checkout, 'HH24:MI') AS gio_ra,
              kg_checkin, kg_checkout
         FROM phong_khung_gio
        WHERE ks_ma = $1 AND kg_ma = $2
        LIMIT 1`,
      [ksMa, kgMa]
    );
    return rows[0] || null;
  },

  /**
   * Trần bán của các (phòng bán được, khung giờ) trong **một ngày**, chọn đúng dòng giá
   * như `chonDongGia` (bắt đầu lớn nhất, hoà thì `gp_id` lớn nhất).
   *
   * @param {string[]} banMaList
   * @param {string} ngay `YYYY-MM-DD`
   * @returns {Promise<Array<{ban_ma:string, kg_ma:string, tran:number}>>}
   */
  getGiaChonTheoNgay: async (banMaList = [], ngay) => {
    const danhSach = Array.from(new Set(banMaList.filter(Boolean)));
    if (!danhSach.length) return [];

    const { rows } = await db.query(
      `SELECT DISTINCT ON (g.phong_ma, g.kg_ma)
              g.phong_ma AS ban_ma, g.kg_ma,
              COALESCE(g.so_luong, 1)::int AS tran
         FROM gia_phong g
        WHERE g.phong_ma = ANY($1)
          AND g.gp_ten_dot = $3
          AND g.gp_giathue > 0
          AND (g.gp_ngaybatdau IS NULL OR g.gp_ngaybatdau <= $2::date)
          AND (g.gp_ngayketthuc IS NULL OR g.gp_ngayketthuc >= $2::date)
        ORDER BY g.phong_ma, g.kg_ma,
                 COALESCE(g.gp_ngaybatdau, DATE '0001-01-01') DESC,
                 g.gp_id DESC
        LIMIT 2000`,
      [danhSach, ngay, TEN_DOT_MAC_DINH]
    );
    return rows;
  },

  /**
   * Dòng gán phòng của các phòng trong một ngày, kèm đơn đang chiếm (TON-13) và
   * nhận/trả phòng thực tế của đúng suất (TON-21).
   * Danh sách **không** trả SĐT khách (SĐT chỉ ở chi tiết ô — §5.1).
   */
  getGanTheoNgay: async (phongMaList = [], ngay) => {
    const danhSach = Array.from(new Set(phongMaList.filter(Boolean)));
    if (!danhSach.length) return [];

    const { rows } = await db.query(
      `SELECT d.phong_ma, d.kg_ma, d.hdks_ma, d.pdd_donvi,
              h.hdks_tenkhach, h.hdks_trangthai_tt, h.hdks_hanthanhtoan,
              c.cki_luc, c.cko_luc, c.cki_so_khach,
              (d.pdd_ngay + kg.kg_checkin) AS bat_dau
         FROM phong_da_dat d
         JOIN hoadonkhachsan h ON h.hdks_ma = d.hdks_ma
         JOIN phong_khung_gio kg ON kg.kg_ma = d.kg_ma
         LEFT JOIN checkin_hdks c
           ON c.hdks_ma = d.hdks_ma AND c.pdd_donvi = d.pdd_donvi
        WHERE d.pdd_ngay = $2::date
          AND d.phong_ma = ANY($1)
        LIMIT 2000`,
      [danhSach, ngay]
    );
    return rows;
  },

  /** Một phòng vật lý thuộc khách sạn (không thuộc / là phòng đại diện ⇒ `null`). */
  getChiTietPhong: async (ksMa, phongMa, ngay) => {
    const params = [...thamSoGoc(ksMa, ngay), phongMa];
    const { rows } = await db.query(
      `${CTE_PHONG}
       SELECT phong_loc.phong_ma, phong_loc.phong_ten, phong_loc.phong_so,
              phong_loc.tang_ten, phong_loc.khu_ten, phong_loc.ban_ma,
              phong_loc.ban_ten, phong_loc.so_phong_vat_ly, phong_loc.da_duyet
         FROM phong_loc
        WHERE phong_loc.phong_ma = $5
        LIMIT 1`,
      params
    );
    return rows[0] || null;
  },

  /**
   * Đơn đang chiếm một ô (phòng, khung giờ, ngày) — chi tiết ô (§5.2).
   * Kèm tổng số phòng của đơn để lễ tân biết đơn còn phòng khác, nhận phòng thực tế
   * của **đúng suất** đang xem (`checkin_hdks`) và **khách lưu trú** đã khai của suất đó
   * (`checkin_khach`, UC-KS-CHECKIN-01 §5.5).
   */
  getDonCuaO: async (phongMa, kgMa, ngay) => {
    const { rows } = await db.query(
      `SELECT d.hdks_ma, d.pdd_donvi,
              h.hdks_tenkhach, h.hdks_sdt, h.hdks_trangthai_tt,
              h.hdks_hanthanhtoan, h.hdks_thoidiemlaphd,
              c.cki_luc, c.cki_so_khach, c.cki_ghi_chu,
              c.cko_luc, c.cko_ghi_chu,
              (d.pdd_ngay + kg.kg_checkin) AS bat_dau,
              cs.nhan_tu, cs.nhan_den,
              kk.khach_dai_dien, kk.so_khach_khai,
              (SELECT COALESCE(SUM(c2.cthd_phong_soluong), 0)::int
                 FROM chitiethd_phong c2
                WHERE c2.hdks_ma = h.hdks_ma) AS so_phong_cua_don,
              (SELECT count(DISTINCT x.phong_ma)::int
                 FROM phong_da_dat x
                WHERE x.hdks_ma = h.hdks_ma) AS so_phong_vat_ly_cua_don
         FROM phong_da_dat d
         JOIN hoadonkhachsan h ON h.hdks_ma = d.hdks_ma
         JOIN phong_khung_gio kg ON kg.kg_ma = d.kg_ma
         LEFT JOIN checkin_hdks c
           ON c.hdks_ma = d.hdks_ma AND c.pdd_donvi = d.pdd_donvi
         LEFT JOIN LATERAL (
           SELECT (array_agg(k.ckk_hoten ORDER BY k.ckk_stt))[1] AS khach_dai_dien,
                  count(*)::int AS so_khach_khai
             FROM checkin_khach k
            WHERE k.hdks_ma = d.hdks_ma
              AND k.pdd_donvi = d.pdd_donvi
         ) kk ON TRUE
         LEFT JOIN LATERAL (
           SELECT min(x.pdd_ngay + kgx.kg_checkin) AS nhan_tu,
                  max(x.pdd_ngay + kgx.kg_checkout
                      + CASE WHEN kgx.kg_checkout <= kgx.kg_checkin
                             THEN interval '1 day' ELSE interval '0' END) AS nhan_den
             FROM phong_da_dat x
             JOIN phong_khung_gio kgx ON kgx.kg_ma = x.kg_ma
            WHERE x.hdks_ma = d.hdks_ma
              AND x.pdd_donvi = d.pdd_donvi
         ) cs ON TRUE
        WHERE d.phong_ma = $1
          AND d.kg_ma = $2
          AND d.pdd_ngay = $3::date
        LIMIT 1`,
      [phongMa, kgMa, ngay]
    );
    return rows[0] || null;
  },

  /**
   * Khách lưu trú **đã khai của một suất** (`checkin_khach`, UC-KS-CHECKIN-01 §5.5).
   * Chi tiết ô dùng để hiện đủ thông tin khai báo lúc check-in (`TON-28`).
   * Sắp theo `ckk_stt` — khách #1 là người đại diện (`CI-21`).
   */
  getKhachCuaSuat: async (hdksMa, donVi) => {
    const { rows } = await db.query(
      `SELECT ckk_stt, ckk_hoten, ckk_loaigiayto, ckk_sogiayto,
              to_char(ckk_ngaysinh, 'YYYY-MM-DD') AS ckk_ngaysinh,
              ckk_gioitinh, ckk_quoctich, ckk_quequan, ckk_thuongtru
         FROM checkin_khach
        WHERE hdks_ma = $1
          AND pdd_donvi = $2
        ORDER BY ckk_stt
        LIMIT 50`,
      [hdksMa, donVi]
    );
    return rows;
  },

  /**
   * Dịch vụ của khách sạn (qua bảng nối `dichvuks_khu`) + trần suất/ngày + giờ phục vụ.
   * Bảng tra cứu nhỏ ⇒ không phân trang nhưng vẫn có `LIMIT 1000` (§6.5, TON-17).
   */
  getDichVu: async (ksMa, khuMa = null) => {
    const { rows } = await db.query(
      `SELECT v.dvks_ma, v.dvks_ten,
              v.dvks_soluotphucphutoidatrongngay AS cap,
              TO_CHAR(v.dvks_khunggiobatdauphucvu, 'HH24:MI') AS gio_bat_dau,
              TO_CHAR(v.dvks_khunggiothoiphucvu, 'HH24:MI') AS gio_ket_thuc
         FROM dichvuks v
        WHERE EXISTS (
              SELECT 1
                FROM dichvuks_khu dk
                JOIN khu ku ON ku.khu_ma = dk.khu_ma
               WHERE dk.dvks_ma = v.dvks_ma
                 AND ku.ks_ma = $1
                 AND ($2::varchar IS NULL OR dk.khu_ma = $2::varchar))
        ORDER BY v.dvks_ten, v.dvks_ma
        LIMIT 1000`,
      [ksMa, khuMa]
    );
    return rows;
  },
};

module.exports = TonPhongKSModel;
