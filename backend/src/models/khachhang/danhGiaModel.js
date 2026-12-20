// src/models/khachhang/danhGiaModel.js
const db = require('../../config/db');

/**
 * Đánh giá **phòng** (`danhgiaphong`), **dịch vụ khách sạn** (`danhgiadichvuks`) và
 * **tiêu chí khách sạn** (`danhgiakhachsan` - vệ sinh/phục vụ) - DG-11.
 * UC-KH-DANHGIA-01, UC-KH-DANHGIA-02, UC-KS-DANHGIA-02, UC-KS-THONGKE-02.
 *
 * Chỉ SQL + map row (BE-MD-01). Hai bảng phòng/dịch vụ có `thoidiem` trong khoá chính nên
 * service kiểm trùng trong transaction; bảng tiêu chí có PK `(hdks_ma, dgks_loai)` nên
 * CSDL tự chặn trùng. `khoaDon` giữ khoá đơn để hai lần gọi đồng thời không tạo hai nhận xét.
 */

/**
 * Ba loại nhận xét hợp nhất thành một danh sách đọc chung.
 * Các cột `khu_ma`, `phong_ma`, `dvks_ma`, `dmdvks_ma` phục vụ bộ lọc thống kê
 * (UC-KS-THONGKE-02): tiêu chí vệ sinh/phục vụ không gắn khu/phòng nên để NULL.
 * `$1` là mã khách sạn; `NULL` = **toàn sàn** (chỉ route admin truyền `NULL`,
 * route khách sạn luôn lấy mã từ token - `SEC-10`).
 */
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
           h.hdks_tenkhach AS ten_khach,
           COALESCE(k.khu_ma, '') AS khu_ma,
           COALESCE(k.khu_ten, 'Chưa xếp khu') AS khu_ten,
           g.phong_ma AS phong_ma,
           COALESCE(NULLIF(p.phong_ten, ''), p.phong_so, p.phong_ma) AS phong_ten,
           NULL::text AS dvks_ma,
           NULL::text AS dmdvks_ma,
           NULL::text AS dmdvks_ten,
           h.ks_ma,
           ks.ks_ten
      FROM danhgiaphong g
      JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
      JOIN phong p ON p.phong_ma = g.phong_ma
      JOIN khachsan ks ON ks.ks_ma = h.ks_ma
      LEFT JOIN danhmucphong dmp ON dmp.dmp_ma = p.dmp_ma
      LEFT JOIN tang tg ON tg.tang_stt = p.tang_stt
      LEFT JOIN khu k ON k.khu_ma = tg.khu_ma
     WHERE ($1::text IS NULL OR h.ks_ma = $1)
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
           h.hdks_tenkhach,
           CASE
             WHEN kv.so_khu = 1 THEN kv.khu_ma
             WHEN kv.so_khu > 1 THEN 'NHIEU_KHU'
             ELSE 'CHUA_XEP_KHU'
           END,
           CASE
             WHEN kv.so_khu = 1 THEN COALESCE(kv.khu_ten, 'Chưa xếp khu')
             WHEN kv.so_khu > 1 THEN 'Nhiều khu'
             ELSE 'Chưa xếp khu'
           END,
           NULL::text,
           NULL::text,
           g.dvks_ma,
           COALESCE(v.dmdvks_ma, ''),
           COALESCE(dm.dmdvks_ten, ''),
           h.ks_ma,
           ks.ks_ten
      FROM danhgiadichvuks g
      JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
      JOIN dichvuks v ON v.dvks_ma = g.dvks_ma
      JOIN khachsan ks ON ks.ks_ma = h.ks_ma
      LEFT JOIN danhmucdichvuks dm ON dm.dmdvks_ma = v.dmdvks_ma
      LEFT JOIN LATERAL (
        SELECT COUNT(*)::int AS so_khu,
               MIN(ku.khu_ma) AS khu_ma,
               MIN(ku.khu_ten) AS khu_ten
          FROM dichvuks_khu dk
          JOIN khu ku ON ku.khu_ma = dk.khu_ma
         WHERE dk.dvks_ma = v.dvks_ma
      ) kv ON TRUE
      WHERE ($1::text IS NULL OR h.ks_ma = $1)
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
           h.hdks_tenkhach,
           NULL::text,
           NULL::text,
           NULL::text,
           NULL::text,
           NULL::text,
           NULL::text,
           NULL::text,
           h.ks_ma,
           ks.ks_ten
      FROM danhgiakhachsan g
      JOIN hoadonkhachsan h ON h.hdks_ma = g.hdks_ma
      JOIN khachsan ks ON ks.ks_ma = h.ks_ma
     WHERE ($1::text IS NULL OR h.ks_ma = $1)
  ) tc`;

const COT_NHAN_XET = `
  tc.loai, tc.hdks_ma, tc.ma_doi_tuong, tc.doi_tuong, tc.sao,
  tc.noidung, tc.phanhoi, tc.phanhoi_thoidiem, tc.thoidiem, tc.ten_khach,
  tc.khu_ma, tc.khu_ten, tc.phong_ma, tc.phong_ten, tc.dvks_ma, tc.dmdvks_ma, tc.dmdvks_ten`;

/**
 * Điều kiện lọc dùng chung. Tham số cố định $2..$11:
 * loai, sao, trạng thái phản hồi, từ ngày, đến ngày, khu, phòng, dịch vụ, danh mục, mã đơn.
 *
 * `$11` (mã đơn) chỉ dùng cho danh sách nhận xét **của một đơn** — trang chi tiết đơn
 * khách sạn (UC-KS-DONHANG-01). Các truy vấn thống kê truyền `null` nên không đổi hành vi.
 */
function buildWhere() {
  return `
    ($2::text IS NULL OR tc.loai = $2)
    AND ($3::int IS NULL OR tc.sao = $3)
    AND (
      $4::text IS NULL
      OR ($4 = 'chua' AND tc.phanhoi IS NULL)
      OR ($4 = 'da' AND tc.phanhoi IS NOT NULL)
    )
    AND ($5::date IS NULL OR tc.thoidiem >= $5::date)
    AND ($6::date IS NULL OR tc.thoidiem < ($6::date + INTERVAL '1 day'))
    AND ($7::text IS NULL OR tc.khu_ma = $7)
    AND ($8::text IS NULL OR tc.phong_ma = $8)
    AND ($9::text IS NULL OR tc.dvks_ma = $9)
    AND ($10::text IS NULL OR tc.dmdvks_ma = $10)
    AND ($11::text IS NULL OR tc.hdks_ma = $11)`;
}

function buildParams(query) {
  return [
    query.loai ?? null,
    query.sao ?? null,
    query.trangThaiPhanHoi ?? null,
    query.tuNgay ?? null,
    query.denNgay ?? null,
    query.khuMa ?? null,
    query.phongMa ?? null,
    query.dvksMa ?? null,
    query.dmdvksMa ?? null,
    query.hdksMa ?? null,
  ];
}

/** Chỉ số tổng hợp theo bộ lọc đang áp dụng. */
const METRICS = `
  COUNT(*)::int AS so_nhan_xet,
  COUNT(*) FILTER (WHERE tc.loai = 'phong')::int AS so_phong,
  COUNT(*) FILTER (WHERE tc.loai = 'dichvu')::int AS so_dichvu,
  COUNT(*) FILTER (WHERE tc.loai = 'vesinh')::int AS so_vesinh,
  COUNT(*) FILTER (WHERE tc.loai = 'phucvu')::int AS so_phucvu,
  AVG(tc.sao) AS diem_trung_binh,
  AVG(tc.sao) FILTER (WHERE tc.loai = 'phong') AS diem_phong,
  AVG(tc.sao) FILTER (WHERE tc.loai = 'dichvu') AS diem_dichvu,
  AVG(tc.sao) FILTER (WHERE tc.loai = 'vesinh') AS diem_vesinh,
  AVG(tc.sao) FILTER (WHERE tc.loai = 'phucvu') AS diem_phucvu,
  COUNT(*) FILTER (WHERE tc.phanhoi IS NULL)::int AS so_chua_phan_hoi,
  COUNT(*) FILTER (WHERE tc.phanhoi IS NOT NULL)::int AS so_da_phan_hoi`;

const KY = {
  ngay: `to_char(tc.thoidiem, 'YYYY-MM-DD')`,
  thang: `to_char(tc.thoidiem, 'YYYY-MM')`,
  nam: `to_char(tc.thoidiem, 'YYYY')`,
};

const NHOM = {
  loai: {
    ma: 'tc.loai',
    ten: `CASE tc.loai
            WHEN 'phong' THEN 'Phòng'
            WHEN 'dichvu' THEN 'Dịch vụ'
            WHEN 'vesinh' THEN 'Vệ sinh'
            ELSE 'Phục vụ'
          END`,
    dieuKien: null,
    nhom: 'tc.loai',
  },
  sao: {
    ma: 'tc.sao::text',
    ten: `tc.sao::text || ' sao'`,
    dieuKien: 'tc.sao IS NOT NULL',
    nhom: 'tc.sao',
  },
  khu: {
    ma: 'tc.khu_ma',
    ten: 'tc.khu_ten',
    dieuKien: `tc.khu_ma IS NOT NULL AND tc.khu_ma <> ''`,
    nhom: 'tc.khu_ma, tc.khu_ten',
  },
  phong: {
    ma: 'tc.phong_ma',
    ten: 'tc.phong_ten',
    dieuKien: `tc.loai = 'phong'`,
    nhom: 'tc.phong_ma, tc.phong_ten',
  },
  dichvu: {
    ma: 'tc.dvks_ma',
    ten: 'tc.doi_tuong',
    dieuKien: `tc.loai = 'dichvu'`,
    nhom: 'tc.dvks_ma, tc.doi_tuong',
  },
  danh_muc_dich_vu: {
    ma: 'tc.dmdvks_ma',
    ten: 'tc.dmdvks_ten',
    dieuKien: `tc.loai = 'dichvu' AND tc.dmdvks_ma IS NOT NULL AND tc.dmdvks_ma <> ''`,
    nhom: 'tc.dmdvks_ma, tc.dmdvks_ten',
  },
};

const DanhGiaModel = {
  /** Giữ khoá một đơn cho tới hết transaction - chặn hai lần gọi song song. */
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

  /**
   * Các suất của đơn **đã trả phòng** - để mở đánh giá ngay trong ngày (DG-01, DG-16).
   * Trả một dòng cho mỗi (suất, ngày) đã trả; hàm thuần tự khử trùng theo `phong_ma`.
   *
   * `phong_da_dat` giữ **phòng vật lý** (phòng con của nhóm, TON-04), còn dòng hoá đơn
   * `chitiethd_phong` (nguồn của `don.phongRows`) giữ **phòng bán được** — phòng đại diện
   * nhóm hoặc phòng độc lập. Phải quy phòng vật lý về phòng bán trước khi so mã, nếu không
   * phòng thuộc nhóm sẽ không bao giờ khớp và bị khoá đánh giá dù đã trả phòng.
   */
  getTraPhong: async (hdksMa) => {
    const { rows } = await db.query(
      `SELECT d.pdd_donvi,
              COALESCE(dai.phong_ma, d.phong_ma) AS phong_ma,
              c.cko_luc
         FROM phong_da_dat d
         JOIN checkin_hdks c
           ON c.hdks_ma = d.hdks_ma AND c.pdd_donvi = d.pdd_donvi
         LEFT JOIN LATERAL (
           SELECT b.phong_ma
             FROM phong v
             JOIN phong b
               ON b.is_dai_dien IS TRUE
              AND b.nhom_phong_ma = v.nhom_phong_ma
            WHERE v.phong_ma = d.phong_ma
              AND v.nhom_phong_ma IS NOT NULL
            LIMIT 1
         ) dai ON TRUE
        WHERE d.hdks_ma = $1
          AND c.cko_luc IS NOT NULL
        ORDER BY d.pdd_donvi
        LIMIT 500`,
      [hdksMa]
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

  /** Một tiêu chí (vệ sinh/phục vụ) của đơn - PK `(hdks_ma, dgks_loai)` chặn trùng. */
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
   * **đánh giá phòng** của khách sạn. Hệ thống tự tính - UC-KS-DANHGIA-01 vẫn giữ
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

  /**
   * Danh sách nhận xét của một khách sạn, **tuỳ chọn** lọc một tiêu chí (`loai` =
   * `phong`/`dichvu`/`vesinh`/`phucvu`; `null` = cả 4 loại). `$2` là tiêu chí, `$3`/`$4`
   * là `LIMIT`/`OFFSET` — trang chi tiết phòng bấm thẻ tiêu chí (UC-KH-PHONG-01).
   */
  listDanhGiaKhachSan: async ({ ksMa, loai = null, limit, offset }) => {
    const { rows } = await db.query(
      `SELECT ${COT_NHAN_XET}
       ${UNION_TAT_CA}
       WHERE ($2::text IS NULL OR tc.loai = $2)
       ORDER BY tc.thoidiem DESC, tc.hdks_ma DESC, tc.loai ASC, tc.ma_doi_tuong ASC
       LIMIT $3 OFFSET $4`,
      [ksMa, loai, limit, offset]
    );
    return rows;
  },

  /** Đếm nhận xét của khách sạn theo cùng bộ lọc `loai` với `listDanhGiaKhachSan`. */
  countDanhGiaKhachSan: async ({ ksMa, loai = null }) => {
    const { rows } = await db.query(
      `SELECT COUNT(*)::int AS total ${UNION_TAT_CA}
        WHERE ($2::text IS NULL OR tc.loai = $2)`,
      [ksMa, loai]
    );
    return rows[0].total;
  },

  // ===== Màn khách sạn =====

  /**
   * Thẻ tổng quan trang nhận xét của khách sạn: 4 điểm + tổng nhận xét + số chưa phản hồi.
   * Nhận bộ lọc của trang thống kê (`UC-KS-THONGKE-02`) để thẻ khớp bảng bên dưới.
   */
  getTongQuanKhachSan: async (ksMa, query = {}) => {
    const { rows } = await db.query(
      `SELECT ${METRICS}
       ${UNION_TAT_CA}
       WHERE ${buildWhere()}`,
      [ksMa, ...buildParams(query)]
    );
    return (
      rows[0] || {
        diem_phong: null,
        diem_dichvu: null,
        diem_vesinh: null,
        diem_phucvu: null,
        so_nhan_xet: 0,
        so_chua_phan_hoi: 0,
        so_da_phan_hoi: 0,
      }
    );
  },

  /** Danh sách nhận xét của khách sạn: lọc 4 loại/số sao/trạng thái/khu/phòng/dịch vụ/ngày. */
  listChoKhachSan: async ({ ksMa, limit, offset, ...query }) => {
    const { rows } = await db.query(
      `SELECT ${COT_NHAN_XET}
       ${UNION_TAT_CA}
       WHERE ${buildWhere()}
       ORDER BY tc.thoidiem DESC, tc.hdks_ma DESC, tc.loai ASC, tc.ma_doi_tuong ASC
       LIMIT $12 OFFSET $13`,
      [ksMa, ...buildParams(query), limit, offset]
    );
    return rows;
  },

  countChoKhachSan: async ({ ksMa, ...query }) => {
    const { rows } = await db.query(
      `SELECT COUNT(*)::int AS total
       ${UNION_TAT_CA}
       WHERE ${buildWhere()}`,
      [ksMa, ...buildParams(query)]
    );
    return rows[0].total;
  },

  /** Nhận xét theo ngày/tháng/năm, phân trang phía server. */
  getTheoThoiGian: async ({ ksMa, limit, offset, nhom, ...query }) => {
    const ky = KY[nhom] || KY.ngay;
    const { rows } = await db.query(
      `SELECT ${ky} AS ky,
              MIN(tc.thoidiem) AS tu_thoi_diem,
              MAX(tc.thoidiem) AS den_thoi_diem,
              ${METRICS}
       ${UNION_TAT_CA}
       WHERE ${buildWhere()}
       GROUP BY ${ky}
       ORDER BY ky DESC
       LIMIT $12 OFFSET $13`,
      [ksMa, ...buildParams(query), limit, offset]
    );
    return rows;
  },

  countTheoThoiGian: async ({ ksMa, nhom, ...query }) => {
    const ky = KY[nhom] || KY.ngay;
    const { rows } = await db.query(
      `SELECT COUNT(*)::int AS total
         FROM (
           SELECT 1
           ${UNION_TAT_CA}
           WHERE ${buildWhere()}
           GROUP BY ${ky}
         ) x`,
      [ksMa, ...buildParams(query)]
    );
    return rows[0].total;
  },

  /** Nhận xét theo một chiều phân tích, phân trang phía server. */
  getTheoNhom: async ({ ksMa, limit, offset, nhom, ...query }) => {
    const group = NHOM[nhom] || NHOM.loai;
    const dieuKien = group.dieuKien ? `AND ${group.dieuKien}` : '';
    const { rows } = await db.query(
      `SELECT ${group.ma} AS ma,
              ${group.ten} AS ten,
              MIN(tc.ks_ten) AS ks_ten,
              ${METRICS}
       ${UNION_TAT_CA}
       WHERE ${buildWhere()}
         ${dieuKien}
       GROUP BY ${group.nhom}
       ORDER BY so_nhan_xet DESC, ma ASC
       LIMIT $12 OFFSET $13`,
      [ksMa, ...buildParams(query), limit, offset]
    );
    return rows;
  },

  countTheoNhom: async ({ ksMa, nhom, ...query }) => {
    const group = NHOM[nhom] || NHOM.loai;
    const dieuKien = group.dieuKien ? `AND ${group.dieuKien}` : '';
    const { rows } = await db.query(
      `SELECT COUNT(*)::int AS total
         FROM (
           SELECT 1
           ${UNION_TAT_CA}
           WHERE ${buildWhere()}
             ${dieuKien}
           GROUP BY ${group.nhom}
         ) x`,
      [ksMa, ...buildParams(query)]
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

  /** Nhận xét phòng đã có của khách sạn - phân biệt 404 (không có) với 409 (đã phản hồi). */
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

  /** Nhận xét dịch vụ đã có của khách sạn - phân biệt 404 với 409. */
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

  /** Nhận xét tiêu chí đã có - phân biệt 404 với 409. */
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
