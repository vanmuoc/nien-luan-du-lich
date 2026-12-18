// src/models/khachsan/thongKeKSModel.js
const db = require('../../config/db');

/**
 * Thống kê doanh thu + bộ lọc nhận xét của khách sạn
 * (UC-KS-THONGKE-01, UC-KS-THONGKE-02). Chỉ SQL + map row (`BE-MD-01`);
 * `ks_ma` do service truyền từ token (`SEC-10`).
 *
 * Nguồn tiền là **dòng hóa đơn** (`chitiethd_phong`, `chitiethd_dvks`):
 *   - `cthd_*_giathue` = giá khách sạn **thực nhận sau khi trả phí sàn** (`GIA-01`);
 *   - `cthd_*_dongia`  = giá khách trả (đã gồm phí sàn);
 *   - `hdks_phisan`    = tổng chênh lệch phí sàn của đơn (`dongia − giathue`).
 *
 * Mốc thời gian: ngày khách trả tiền `thanhtoan_hdks.tt_thoidiemtt`; đơn chưa
 * thanh toán lấy ngày lập hóa đơn `hoadonkhachsan.hdks_thoidiemlaphd` (`TK-02`).
 */

/**
 * Hai cách tính tiền của một dòng (`TK-03`). `giathue` **đã là** số khách sạn thực nhận
 * sau khi trả phí sàn; trừ thêm `dongia − giathue` lần nữa là trừ hai lần (sai).
 */
const MONEY = {
  ks_nhan: '(d.giathue * d.soluong)',
  khach_tra: '(d.dongia * d.soluong)',
};

/**
 * Điều kiện trên bảng `hoadonkhachsan h` + `thanhtoan_hdks tt`.
 * `$1` là mã khách sạn; `NULL` = gộp **toàn sàn** (chỉ route admin truyền `NULL`,
 * route khách sạn luôn truyền mã từ token - `SEC-10`).
 */
function buildDonWhere({ trangThai, tuNgay, denNgay }) {
  const conditions = ['($1::text IS NULL OR h.ks_ma = $1)'];
  const params = [];

  if (trangThai === 'da_tt') {
    conditions.push(`h.hdks_trangthai_tt = 'DA_THANH_TOAN'`);
  } else if (trangThai === 'chua_tt') {
    // Đơn tạm 2 phút không còn trong thống kê (`TT-03`): không có tiền thì **không có
    // đơn**, nên bộ lọc này không bao giờ trả dòng nào. Giữ tham số để FE/link cũ không
    // gãy (`TK-04`), nhưng điều kiện là hằng `FALSE` thay vì `CHUA_THANH_TOAN`.
    conditions.push('FALSE');
  } else {
    // `tat_ca`: chỉ đơn đã trả; loại hóa đơn đã hoàn tiền (`TK-04`).
    conditions.push(`h.hdks_trangthai_tt = 'DA_THANH_TOAN'`);
  }

  if (tuNgay) {
    params.push(tuNgay);
    conditions.push(
      `COALESCE(tt.tt_thoidiemtt, h.hdks_thoidiemlaphd) >= $${params.length + 1}::date`
    );
  }
  if (denNgay) {
    params.push(denNgay);
    conditions.push(
      `COALESCE(tt.tt_thoidiemtt, h.hdks_thoidiemlaphd) < ($${params.length + 1}::date + INTERVAL '1 day')`
    );
  }

  return { where: conditions.join(' AND '), params };
}

/**
 * CTE chung: `don` (hóa đơn đã lọc) → `dong_phong`, `dong_dichvu` → `dong`
 * (mỗi dòng chi tiết kèm đủ chiều phân tích).
 */
function buildCte(where) {
  return `
  WITH don AS (
    SELECT h.hdks_ma,
           COALESCE(tt.tt_thoidiemtt, h.hdks_thoidiemlaphd) AS thoi_diem,
           h.ks_ma,
           ks.ks_ten
      FROM hoadonkhachsan h
      LEFT JOIN thanhtoan_hdks tt
        ON tt.hdks_ma = h.hdks_ma
       AND tt.tt_trangthai = 'DA_THANH_TOAN'
      LEFT JOIN khachsan ks ON ks.ks_ma = h.ks_ma
     WHERE ${where}
  ),
  dong_phong AS (
    SELECT d.hdks_ma,
           d.thoi_diem,
           d.ks_ma,
           d.ks_ten,
           'phong'::text AS loai_dong,
           r.phong_ma AS ma,
           COALESCE(NULLIF(p.phong_ten, ''), p.phong_so, r.phong_ma) AS ten,
           COALESCE(p.dmp_ma, '') AS dmp_ma,
           COALESCE(dmp.dmp_ten, 'Chưa phân loại') AS dmp_ten,
           COALESCE(p.lp_ma, '') AS lp_ma,
           COALESCE(lp.lp_ten, 'Chưa phân loại') AS lp_ten,
           COALESCE(k.khu_ma, '') AS khu_ma,
           COALESCE(k.khu_ten, 'Chưa xếp khu') AS khu_ten,
           NULL::text AS dmdvks_ma,
           NULL::text AS dmdvks_ten,
           r.cthd_phong_soluong::numeric AS soluong,
           COALESCE(r.cthd_phong_dongia, 0)::numeric AS dongia,
           COALESCE(r.cthd_phong_giathue, 0)::numeric AS giathue
      FROM don d
      JOIN chitiethd_phong r ON r.hdks_ma = d.hdks_ma
      JOIN phong p ON p.phong_ma = r.phong_ma
      LEFT JOIN danhmucphong dmp ON dmp.dmp_ma = p.dmp_ma
      LEFT JOIN loaiphong lp ON lp.lp_ma = p.lp_ma
      LEFT JOIN tang tg ON tg.tang_stt = p.tang_stt
      LEFT JOIN khu k ON k.khu_ma = tg.khu_ma
  ),
  dong_dichvu AS (
    SELECT d.hdks_ma,
           d.thoi_diem,
           d.ks_ma,
           d.ks_ten,
           'dichvu'::text AS loai_dong,
           s.dvks_ma AS ma,
           v.dvks_ten AS ten,
           NULL::text AS dmp_ma,
           NULL::text AS dmp_ten,
           NULL::text AS lp_ma,
           NULL::text AS lp_ten,
           CASE
             WHEN k.so_khu = 1 THEN k.khu_ma
             WHEN k.so_khu > 1 THEN 'NHIEU_KHU'
             ELSE 'CHUA_XEP_KHU'
           END AS khu_ma,
           CASE
             WHEN k.so_khu = 1 THEN COALESCE(k.khu_ten, 'Chưa xếp khu')
             WHEN k.so_khu > 1 THEN 'Nhiều khu'
             ELSE 'Chưa xếp khu'
           END AS khu_ten,
           COALESCE(v.dmdvks_ma, '') AS dmdvks_ma,
           COALESCE(dm.dmdvks_ten, 'Chưa phân loại') AS dmdvks_ten,
           s.cthd_dvks_soluong::numeric AS soluong,
           COALESCE(s.cthd_dvks_dongia, 0)::numeric AS dongia,
           COALESCE(s.cthd_dvks_giathue, 0)::numeric AS giathue
      FROM don d
      JOIN chitiethd_dvks s ON s.hdks_ma = d.hdks_ma
      JOIN dichvuks v ON v.dvks_ma = s.dvks_ma
      LEFT JOIN danhmucdichvuks dm ON dm.dmdvks_ma = v.dmdvks_ma
      LEFT JOIN LATERAL (
        SELECT COUNT(*)::int AS so_khu,
               MIN(ku.khu_ma) AS khu_ma,
               MIN(ku.khu_ten) AS khu_ten
          FROM dichvuks_khu dk
          JOIN khu ku ON ku.khu_ma = dk.khu_ma
         WHERE dk.dvks_ma = v.dvks_ma
      ) k ON TRUE
  ),
  dong AS (
    SELECT loai_dong, hdks_ma, thoi_diem, ma, ten,
           ks_ma, ks_ten,
           dmp_ma, dmp_ten, lp_ma, lp_ten, khu_ma, khu_ten,
           dmdvks_ma, dmdvks_ten, soluong, dongia, giathue
      FROM dong_phong
    UNION ALL
    SELECT loai_dong, hdks_ma, thoi_diem, ma, ten,
           ks_ma, ks_ten,
           dmp_ma, dmp_ten, lp_ma, lp_ten, khu_ma, khu_ten,
           dmdvks_ma, dmdvks_ten, soluong, dongia, giathue
      FROM dong_dichvu
  )`;
}

/** Biểu thức tiền của một dòng; service đã validate `cheDo`. */
function moneyExpr(cheDo) {
  return MONEY[cheDo] || MONEY.ks_nhan;
}

/** Các chỉ số dùng chung cho mọi bảng tổng hợp. */
function metrics(cheDo) {
  const tien = moneyExpr(cheDo);
  return `
    COALESCE(SUM(${tien}), 0)::numeric AS tong_doanh_thu,
    COALESCE(SUM(${tien}) FILTER (WHERE d.loai_dong = 'phong'), 0)::numeric AS doanh_thu_phong,
    COALESCE(SUM(${tien}) FILTER (WHERE d.loai_dong = 'dichvu'), 0)::numeric AS doanh_thu_dichvu,
    COUNT(DISTINCT d.hdks_ma)::int AS so_hoa_don,
    COUNT(*) FILTER (WHERE d.loai_dong = 'phong')::int AS so_dong_phong,
    COUNT(*) FILTER (WHERE d.loai_dong = 'dichvu')::int AS so_dong_dich_vu,
    COALESCE(SUM(d.soluong) FILTER (WHERE d.loai_dong = 'phong'), 0)::numeric AS so_luong_phong,
    COALESCE(SUM(d.soluong) FILTER (WHERE d.loai_dong = 'dichvu'), 0)::numeric AS so_luong_dich_vu,
    COALESCE(SUM((d.dongia - d.giathue) * d.soluong), 0)::numeric AS phi_san`;
}

const KY = {
  ngay: `to_char(d.thoi_diem, 'YYYY-MM-DD')`,
  thang: `to_char(d.thoi_diem, 'YYYY-MM')`,
  nam: `to_char(d.thoi_diem, 'YYYY')`,
};

const NHOM = {
  /**
   * Mỗi khách sạn một dòng (`TK-15`). Chỉ màn quản trị sàn vẽ lựa chọn này; màn khách sạn
   * nếu gọi cũng chỉ trả đúng một dòng của chính mình.
   */
  khach_san: {
    ma: 'd.ks_ma',
    ten: 'd.ks_ten',
    from: 'FROM dong d',
    nhom: 'd.ks_ma, d.ks_ten',
  },
  khu: {
    ma: 'd.khu_ma',
    ten: 'd.khu_ten',
    from: 'FROM dong d',
    nhom: 'd.khu_ma, d.khu_ten',
  },
  danh_muc_phong: {
    ma: 'd.dmp_ma',
    ten: 'd.dmp_ten',
    from: "FROM dong d WHERE d.loai_dong = 'phong'",
    nhom: 'd.dmp_ma, d.dmp_ten',
  },
  loai_phong: {
    ma: 'd.lp_ma',
    ten: 'd.lp_ten',
    from: "FROM dong d WHERE d.loai_dong = 'phong'",
    nhom: 'd.lp_ma, d.lp_ten',
  },
  phong: {
    ma: 'd.ma',
    ten: 'd.ten',
    from: "FROM dong d WHERE d.loai_dong = 'phong'",
    nhom: 'd.ma, d.ten',
  },
  danh_muc_dich_vu: {
    ma: 'd.dmdvks_ma',
    ten: 'd.dmdvks_ten',
    from: "FROM dong d WHERE d.loai_dong = 'dichvu'",
    nhom: 'd.dmdvks_ma, d.dmdvks_ten',
  },
  dich_vu: {
    ma: 'd.ma',
    ten: 'd.ten',
    from: "FROM dong d WHERE d.loai_dong = 'dichvu'",
    nhom: 'd.ma, d.ten',
  },
};

const ThongKeKSModel = {
  /** Một dòng tổng quan theo bộ lọc. */
  getTongQuan: async (ksMa, query) => {
    const { where, params } = buildDonWhere(query);
    const { rows } = await db.query(
      `${buildCte(where)}
       SELECT ${metrics(query.cheDo)}
         FROM dong d`,
      [ksMa, ...params]
    );
    return rows[0];
  },

  /** Doanh thu theo ngày/tháng/năm, phân trang phía server. */
  getTheoThoiGian: async (ksMa, query) => {
    const { where, params } = buildDonWhere(query);
    const ky = KY[query.nhom] || KY.ngay;
    const { rows } = await db.query(
      `${buildCte(where)}
       SELECT ${ky} AS ky,
              MIN(d.thoi_diem) AS tu_thoi_diem,
              MAX(d.thoi_diem) AS den_thoi_diem,
              ${metrics(query.cheDo)}
         FROM dong d
        GROUP BY ${ky}
        ORDER BY ky DESC
        LIMIT $${params.length + 2} OFFSET $${params.length + 3}`,
      [ksMa, ...params, query.limit, query.offset]
    );
    return rows;
  },

  countTheoThoiGian: async (ksMa, query) => {
    const { where, params } = buildDonWhere(query);
    const ky = KY[query.nhom] || KY.ngay;
    const { rows } = await db.query(
      `${buildCte(where)}
       SELECT COUNT(*)::int AS total
         FROM (SELECT 1 FROM dong d GROUP BY ${ky}) x`,
      [ksMa, ...params]
    );
    return rows[0].total;
  },

  /** Doanh thu theo một chiều phân tích, phân trang phía server. */
  getTheoNhom: async (ksMa, query) => {
    const { where, params } = buildDonWhere(query);
    const nhom = NHOM[query.nhom] || NHOM.khu;
    const { rows } = await db.query(
      `${buildCte(where)}
       SELECT ${nhom.ma} AS ma,
              ${nhom.ten} AS ten,
              MIN(d.ks_ten) AS ks_ten,
              ${metrics(query.cheDo)}
         ${nhom.from}
        GROUP BY ${nhom.nhom}
        ORDER BY tong_doanh_thu DESC, ma ASC
        LIMIT $${params.length + 2} OFFSET $${params.length + 3}`,
      [ksMa, ...params, query.limit, query.offset]
    );
    return rows;
  },

  countTheoNhom: async (ksMa, query) => {
    const { where, params } = buildDonWhere(query);
    const nhom = NHOM[query.nhom] || NHOM.khu;
    const { rows } = await db.query(
      `${buildCte(where)}
       SELECT COUNT(*)::int AS total
         FROM (SELECT 1 ${nhom.from} GROUP BY ${nhom.nhom}) x`,
      [ksMa, ...params]
    );
    return rows[0].total;
  },

  /**
   * Bộ lọc của trang thống kê nhận xét: khu, phòng, dịch vụ, danh mục dịch vụ.
   * Chỉ đọc, giới hạn số dòng để dropdown không phình (`FE-PAG-04`).
   * `ksMa = NULL` ⇒ gộp toàn sàn: trả kèm `ks_ten` để service ghép nhãn có tên khách sạn.
   */
  getBoLocDanhGia: async (ksMa) => {
    const [khu, phong, dichVu, danhMuc] = await Promise.all([
      db.query(
        `SELECT k.khu_ma AS ma, k.khu_ten AS ten, ks.ks_ten
           FROM khu k
           JOIN khachsan ks ON ks.ks_ma = k.ks_ma
          WHERE ($1::text IS NULL OR k.ks_ma = $1)
          ORDER BY ks.ks_ten ASC, k.khu_ten ASC
          LIMIT 500`,
        [ksMa]
      ),
      db.query(
        `SELECT p.phong_ma AS ma,
                COALESCE(NULLIF(p.phong_ten, ''), p.phong_so, p.phong_ma) AS ten,
                COALESCE(tg.khu_ma, '') AS khu_ma,
                ks.ks_ten
           FROM phong p
           JOIN danhmucphong dmp ON dmp.dmp_ma = p.dmp_ma
           JOIN khachsan ks ON ks.ks_ma = dmp.ks_ma
           LEFT JOIN tang tg ON tg.tang_stt = p.tang_stt
          WHERE ($1::text IS NULL OR dmp.ks_ma = $1)
          ORDER BY ks.ks_ten ASC, ten ASC
          LIMIT 2000`,
        [ksMa]
      ),
      db.query(
        `SELECT v.dvks_ma AS ma, v.dvks_ten AS ten,
                COALESCE(v.dmdvks_ma, '') AS dmdvks_ma,
                ks.ks_ten
           FROM dichvuks v
           JOIN danhmucdichvuks dm ON dm.dmdvks_ma = v.dmdvks_ma
           JOIN khachsan ks ON ks.ks_ma = dm.ks_ma
          WHERE ($1::text IS NULL OR dm.ks_ma = $1)
          ORDER BY ks.ks_ten ASC, v.dvks_ten ASC
          LIMIT 2000`,
        [ksMa]
      ),
      db.query(
        `SELECT dm.dmdvks_ma AS ma, dm.dmdvks_ten AS ten, ks.ks_ten
           FROM danhmucdichvuks dm
           JOIN khachsan ks ON ks.ks_ma = dm.ks_ma
          WHERE ($1::text IS NULL OR dm.ks_ma = $1)
          ORDER BY ks.ks_ten ASC, dm.dmdvks_ten ASC
          LIMIT 500`,
        [ksMa]
      ),
    ]);

    return {
      khu: khu.rows,
      phong: phong.rows,
      dich_vu: dichVu.rows,
      danh_muc_dich_vu: danhMuc.rows,
    };
  },
};

/** Chỉ để test công thức + chiều phân tích (`thongKeKSModel.test.js`); nghiệp vụ dùng `moneyExpr`/`NHOM`. */
ThongKeKSModel.MONEY = MONEY;
ThongKeKSModel.NHOM = NHOM;

module.exports = ThongKeKSModel;
