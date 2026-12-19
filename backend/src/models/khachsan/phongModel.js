// src/models/khachsan/phongModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');
const { WHERE_PHONG_DAI_DIEN_HOAC_DOC_LAP } = require('../../shared/utils/phongCongKhai');
const { mapPhongDienTich } = require('../../shared/utils/phongDienTich');
const { formatDateOnly } = require('../../shared/utils/dateOnly');

const TABLE = 'phong';

/**
 * Phòng vật lý: phòng con của một nhóm **còn** phòng đại diện. Nhóm mất đại diện
 * được coi là phòng độc lập (cùng quy ước `WHERE_PHONG_DAI_DIEN_HOAC_DOC_LAP`).
 * Dùng cho bộ lọc "Phòng đại diện" ở UC-ADM-KHACHSAN-02.
 */
const WHERE_PHONG_VAT_LY = `(p.is_dai_dien = FALSE AND EXISTS (
          SELECT 1
            FROM ${TABLE} r
           WHERE r.nhom_phong_ma = p.nhom_phong_ma
             AND r.is_dai_dien = TRUE))`;

/**
 * Trạng thái duyệt hiệu lực của phòng (alias ngoài phải là `p`).
 * - Phòng đại diện và phòng độc lập: lấy trạng thái mới nhất của chính phòng.
 * - Phòng vật lý: kế thừa trạng thái của phòng đại diện cùng `nhom_phong_ma`,
 *   vì chỉ phòng đại diện được gửi duyệt / duyệt / đình chỉ.
 */
const EFFECTIVE_STATUS_JOIN = `
  LEFT JOIN LATERAL (
    SELECT c.ttdp_ma, ts.ttdp_ten, c.thoigian, c.yeu_cau_ks, c.phan_hoi_san
      FROM chi_tiet_tt_duyet_phong c
      JOIN trang_thai_duyet_phong ts ON ts.ttdp_ma = c.ttdp_ma
     WHERE c.phong_ma = COALESCE(
             (SELECT r.phong_ma
                FROM phong r
               WHERE r.nhom_phong_ma = p.nhom_phong_ma
                 AND r.is_dai_dien = TRUE
               LIMIT 1),
             p.phong_ma)
     ORDER BY c.thoigian DESC, c.id DESC
     LIMIT 1
  ) tt ON TRUE`;

/** Cột trả về của danh sách phòng (dùng chung cho phân trang theo dòng và theo mục). */
const LIST_SELECT = `p.phong_ma, p.phong_ten, p.phong_so, p.phong_succhua, p.phong_dientich, p.phong_danhgia,
        p.phong_luotthich, p.phong_luotxem, p.phong_luotmua,
        p.tang_stt, p.dmp_ma, p.lp_ma, p.ndv_ma, p.is_dai_dien, p.nhom_phong_ma,
        t.tang_ten, k.khu_ten, k.khu_ma, dmp.dmp_ten, lp.lp_ten,
        tt.ttdp_ma, tt.ttdp_ten,
        dai.phong_ma AS dai_dien_ma,
        COALESCE(dai.phong_ten, p.phong_ten) AS dai_dien_ten,
        dai.phong_so AS dai_dien_so,
        dai_tang.tang_stt AS dai_dien_tang_stt,
        dai_tang.tang_ten AS dai_dien_tang_ten,
        COALESCE((
          SELECT COUNT(*)::int
            FROM phong con
           WHERE con.nhom_phong_ma = p.nhom_phong_ma
             AND con.is_dai_dien = false
        ), 0) AS so_phong_con`;

/** Nguồn dữ liệu tối thiểu cho lọc/đếm (alias `p` theo quy ước của model). */
const LIST_JOIN = `FROM ${TABLE} p
        JOIN tang t ON p.tang_stt = t.tang_stt
        JOIN khu k ON t.khu_ma = k.khu_ma`;

/**
 * Nguồn dữ liệu cho câu đếm: đủ join để dùng chung `buildListFilter`
 * (bộ lọc trạng thái duyệt đọc alias `tt` của `EFFECTIVE_STATUS_JOIN`).
 */
const LIST_COUNT_FROM = `${LIST_JOIN}
        ${EFFECTIVE_STATUS_JOIN}`;

/** Nguồn dữ liệu đầy đủ để trả danh sách phòng (hạng phòng, đại diện, trạng thái). */
const LIST_FROM = `${LIST_JOIN}
        LEFT JOIN danhmucphong dmp ON p.dmp_ma = dmp.dmp_ma
        LEFT JOIN loaiphong lp ON p.lp_ma = lp.lp_ma
        LEFT JOIN LATERAL (
          SELECT r.phong_ma, r.phong_ten, r.phong_so, r.tang_stt
            FROM phong r
           WHERE r.nhom_phong_ma = p.nhom_phong_ma
             AND r.is_dai_dien = TRUE
           LIMIT 1
        ) dai ON TRUE
        LEFT JOIN tang dai_tang ON dai_tang.tang_stt = dai.tang_stt
        ${EFFECTIVE_STATUS_JOIN}`;

/**
 * Khoá nhóm hiển thị của một phòng: `nhom_phong_ma` khi nhóm còn phòng đại diện,
 * ngược lại là chính `phong_ma` (nhóm mất đại diện được coi là phòng độc lập,
 * cùng quy ước `WHERE_PHONG_DAI_DIEN_HOAC_DOC_LAP`).
 */
const KHOA_NHOM = `COALESCE((
          SELECT r.nhom_phong_ma
            FROM ${TABLE} r
           WHERE r.nhom_phong_ma = p.nhom_phong_ma
             AND r.is_dai_dien = TRUE
           LIMIT 1), p.phong_ma)`;

/** Dựng `WHERE` + tham số cho danh sách phòng (dùng chung hai kiểu phân trang). */
function buildListFilter({
  ksMa,
  q,
  khuMa,
  tangStt,
  dmpMa,
  lpMa,
  ttdpMa,
  ttpMa,
  ttpNgay,
  daiDien,
  chiChon,
}) {
  const params = [ksMa];
  const clauses = ['k.ks_ma = $1'];

  const keyword = likePattern(q);
  if (keyword) {
    params.push(keyword);
    // Ô tìm kiếm nhận cả tên hiển thị và số phòng vật lý (`UC-KS-PHONG-03` §5).
    clauses.push(
      `(p.phong_ten ILIKE $${params.length} OR p.phong_so ILIKE $${params.length})`
    );
  }
  if (khuMa) {
    params.push(khuMa);
    clauses.push(`k.khu_ma = $${params.length}`);
  }
  if (tangStt) {
    params.push(tangStt);
    clauses.push(`p.tang_stt = $${params.length}`);
  }
  if (dmpMa) {
    params.push(dmpMa);
    clauses.push(`p.dmp_ma = $${params.length}`);
  }
  if (lpMa) {
    params.push(lpMa);
    clauses.push(`p.lp_ma = $${params.length}`);
  }
  if (ttdpMa) {
    // `TTDP01` gồm cả phòng chưa có dòng trạng thái (cùng quy ước `countByKhuTang`).
    if (ttdpMa === 'TTDP01') {
      clauses.push(`(tt.ttdp_ma = 'TTDP01' OR tt.ttdp_ma IS NULL)`);
    } else {
      params.push(ttdpMa);
      clauses.push(`tt.ttdp_ma = $${params.length}`);
    }
  }
  if (ttpMa) {
    // Trạng thái hoạt động là dòng `chi_tiet_tt_phong` phủ ngày đang xem.
    const ngay = ttpNgay || formatDateOnly();
    params.push(ttpMa, ngay);
    clauses.push(`EXISTS (
      SELECT 1
        FROM chi_tiet_tt_phong ctp
       WHERE ctp.phong_ma = p.phong_ma
         AND ctp.ttp_ma = $${params.length - 1}
         AND ctp.ttp_thoidiembd <= $${params.length}
         AND ctp.ttp_thoidiemkt >= $${params.length}
    )`);
  }
  if (daiDien === 'true') {
    clauses.push('p.is_dai_dien = TRUE');
  } else if (daiDien === 'false') {
    clauses.push(WHERE_PHONG_VAT_LY);
  }
  // Cột chọn phòng chỉ cần đại diện/độc lập; phòng vật lý xem ở panel phòng cha.
  // Nhóm không còn phòng đại diện được coi là phòng độc lập (dữ liệu cũ).
  // Dùng chung với trang khách + màn duyệt của sàn (`shared/utils/phongCongKhai.js`).
  if (chiChon) {
    clauses.push(WHERE_PHONG_DAI_DIEN_HOAC_DOC_LAP);
  }

  return { params, where: `WHERE ${clauses.join(' AND ')}` };
}

/**
 * Phòng của khách sạn. Chỉ SQL + map row (BE-MD-01).
 * `phong` không có `ks_ma` nên mọi truy vấn theo khách sạn đi qua `tang` → `khu`.
 */
const PhongModel = {
  /** Phòng của một tầng, kèm trạng thái duyệt hiệu lực. */
  getByTang: async (tangStt) => {
    const { rows } = await db.query(
      `SELECT p.*, tt.ttdp_ma, tt.ttdp_ten, tt.thoigian, tt.yeu_cau_ks, tt.phan_hoi_san
         FROM ${TABLE} p
         ${EFFECTIVE_STATUS_JOIN}
        WHERE p.tang_stt = $1
        ORDER BY p.phong_so ASC NULLS LAST, p.phong_ten ASC
        LIMIT 1000`,
      [tangStt]
    );
    return rows.map(mapPhongDienTich);
  },

  /** Danh sách phòng của khách sạn, phân trang phía server (PERF-07). */
  getPage: async (query) => {
    // `gomNhom` đổi đơn vị phân trang từ **dòng** sang **mục** (nhóm/phòng độc
    // lập) để một nhóm không bị cắt ngang trang (UC-KS-PHONG-02). `chiChon`
    // (cột chọn phòng) vẫn đi đường phân trang theo dòng.
    if (query.gomNhom && !query.chiChon) return PhongModel.getPageByGroup(query);

    const { limit, offset } = query;
    const { params, where } = buildListFilter(query);

    const [items, count] = await Promise.all([
      db.query(
        `SELECT ${LIST_SELECT}
           ${LIST_FROM}
           ${where}
          ORDER BY k.khu_ten ASC, t.tang_ten ASC, p.phong_so ASC NULLS LAST, p.phong_ten ASC
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
      db.query(
        `SELECT COUNT(*)::int AS total
           ${LIST_COUNT_FROM}
           ${where}`,
        params
      ),
    ]);

    return { items: items.rows.map(mapPhongDienTich), total: count.rows[0].total };
  },

  /**
   * Danh sách phòng **phân trang theo mục** (`gomNhom=true`, UC-KS-PHONG-02).
   *
   * Một "mục" là một nhóm đại diện + phòng con, hoặc một phòng độc lập. Trang
   * trả **trọn mục** nên frontend không phải ghép thẻ đại diện ngoài trang nữa.
   * `pageSize` đếm mục; bộ lọc chỉ quyết định mục nào xuất hiện, không cắt bớt
   * phòng bên trong mục đã chọn.
   */
  getPageByGroup: async (query) => {
    const { ksMa, limit, offset } = query;
    const { params, where } = buildListFilter(query);

    const [count, muc] = await Promise.all([
      db.query(
        `SELECT COUNT(DISTINCT ${KHOA_NHOM})::int AS total
           ${LIST_COUNT_FROM}
           ${where}`,
        params
      ),
      db.query(
        `SELECT muc.khoa_nhom
           FROM (
             SELECT ${KHOA_NHOM} AS khoa_nhom,
                    k.khu_ten, t.tang_ten, p.phong_so, p.phong_ten
               ${LIST_JOIN}
              WHERE k.ks_ma = $1 AND ${WHERE_PHONG_DAI_DIEN_HOAC_DOC_LAP}
           ) muc
          WHERE muc.khoa_nhom IN (
                  SELECT DISTINCT ${KHOA_NHOM}
                    ${LIST_COUNT_FROM}
                    ${where})
          ORDER BY muc.khu_ten, muc.tang_ten, muc.phong_so ASC NULLS LAST, muc.phong_ten
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
    ]);

    const khoaNhom = muc.rows.map((row) => row.khoa_nhom);
    if (!khoaNhom.length) return { items: [], total: count.rows[0].total };

    const items = await db.query(
      `SELECT ${LIST_SELECT}
         ${LIST_FROM}
         JOIN unnest($2::text[]) WITH ORDINALITY AS muc_trang(khoa_nhom, thu_tu)
           ON muc_trang.khoa_nhom = ${KHOA_NHOM}
        WHERE k.ks_ma = $1
        ORDER BY muc_trang.thu_tu, p.is_dai_dien DESC, p.phong_so ASC NULLS LAST, p.phong_ten`,
      [ksMa, khoaNhom]
    );

    return { items: items.rows.map(mapPhongDienTich), total: count.rows[0].total };
  },

  /**
   * Số liệu cho thanh lọc phòng của một khách sạn (UC-ADM-KHACHSAN-02):
   * tổng phòng, đếm theo trạng thái duyệt hiệu lực, trạng thái hoạt động tại
   * `ngay` (`chi_tiet_tt_phong`), số phòng theo danh mục của khách sạn và
   * loại phòng sàn, cùng số phòng đại diện / vật lý / độc lập.
   *
   * Danh mục và loại phòng trả **đủ** (kể cả chưa có phòng) với `so_phong = 0`.
   */
  getBoLoc: async (ksMa, ngay) => {
    const [tongHop, trangThaiDuyet, trangThaiHoatDong, danhMuc, loaiPhong] =
      await Promise.all([
        db.query(
          `SELECT COUNT(*)::int AS tong,
                  COUNT(*) FILTER (WHERE p.is_dai_dien)::int AS dai_dien,
                  COUNT(*) FILTER (WHERE ${WHERE_PHONG_VAT_LY})::int AS vat_ly,
                  COUNT(*) FILTER (
                    WHERE p.is_dai_dien = FALSE AND NOT ${WHERE_PHONG_VAT_LY}
                  )::int AS doc_lap
             ${LIST_JOIN}
            WHERE k.ks_ma = $1`,
          [ksMa]
        ),
        db.query(
          `WITH dem AS (
             SELECT COALESCE(tt.ttdp_ma, 'TTDP01') AS ttdp_ma,
                    COUNT(*)::int AS so_phong
               ${LIST_COUNT_FROM}
              WHERE k.ks_ma = $1
              GROUP BY COALESCE(tt.ttdp_ma, 'TTDP01')
           )
           SELECT ts.ttdp_ma, ts.ttdp_ten, COALESCE(dem.so_phong, 0)::int AS so_phong
             FROM trang_thai_duyet_phong ts
             LEFT JOIN dem ON dem.ttdp_ma = ts.ttdp_ma
            ORDER BY ts.ttdp_ma ASC`,
          [ksMa]
        ),
        db.query(
          `WITH dem AS (
             SELECT ctp.ttp_ma, COUNT(DISTINCT ctp.phong_ma)::int AS so_phong
               FROM chi_tiet_tt_phong ctp
               JOIN phong p ON p.phong_ma = ctp.phong_ma
               JOIN tang t ON t.tang_stt = p.tang_stt
               JOIN khu k ON k.khu_ma = t.khu_ma
              WHERE k.ks_ma = $1
                AND ctp.ttp_thoidiembd <= $2
                AND ctp.ttp_thoidiemkt >= $2
              GROUP BY ctp.ttp_ma
           )
           SELECT ts.ttp_ma, ts.ttp_ten, COALESCE(dem.so_phong, 0)::int AS so_phong
             FROM trang_thai_phong ts
             LEFT JOIN dem ON dem.ttp_ma = ts.ttp_ma
            ORDER BY ts.ttp_ma ASC`,
          [ksMa, ngay]
        ),
        db.query(
          `WITH dem AS (
             SELECT p.dmp_ma, COUNT(*)::int AS so_phong
               ${LIST_JOIN}
              WHERE k.ks_ma = $1
              GROUP BY p.dmp_ma
           )
           SELECT d.dmp_ma, d.dmp_ten, COALESCE(dem.so_phong, 0)::int AS so_phong
             FROM danhmucphong d
             LEFT JOIN dem ON dem.dmp_ma = d.dmp_ma
            WHERE d.ks_ma = $1
            ORDER BY d.dmp_ma ASC`,
          [ksMa]
        ),
        db.query(
          `WITH dem AS (
             SELECT p.lp_ma, COUNT(*)::int AS so_phong
               ${LIST_JOIN}
              WHERE k.ks_ma = $1
              GROUP BY p.lp_ma
           )
           SELECT lp.lp_ma, lp.lp_ten, COALESCE(dem.so_phong, 0)::int AS so_phong
             FROM loaiphong lp
             LEFT JOIN dem ON dem.lp_ma = lp.lp_ma
            ORDER BY COALESCE(dem.so_phong, 0) DESC, lp.lp_ma ASC`,
          [ksMa]
        ),
      ]);

    const dem = tongHop.rows[0] || {};
    return {
      tong: dem.tong ?? 0,
      dai_dien: dem.dai_dien ?? 0,
      vat_ly: dem.vat_ly ?? 0,
      doc_lap: dem.doc_lap ?? 0,
      trang_thai_duyet: trangThaiDuyet.rows,
      trang_thai_hoat_dong: trangThaiHoatDong.rows,
      danh_muc: danhMuc.rows,
      loai_phong: loaiPhong.rows,
    };
  },

  /** Đếm phòng của tầng theo trạng thái duyệt hiệu lực (gồm cả phòng vật lý). */
  getStatusCountsByTang: async (tangStt) => {
    const { rows } = await db.query(
      `SELECT COUNT(*)::int AS tong,
              COUNT(*) FILTER (WHERE tt.ttdp_ma = 'TTDP02')::int AS cho_duyet,
              COUNT(*) FILTER (WHERE tt.ttdp_ma = 'TTDP03')::int AS da_duyet
         FROM ${TABLE} p
         ${EFFECTIVE_STATUS_JOIN}
        WHERE p.tang_stt = $1`,
      [tangStt]
    );
    return rows[0] || { tong: 0, cho_duyet: 0, da_duyet: 0 };
  },

  /**
   * Đếm phòng theo từng tầng của cả khách sạn (cây Khu → Tầng).
   * Trạng thái theo trạng thái hiệu lực: phòng vật lý kế thừa đại diện
   * (`UC-KS-KHUTANG-01`). Phòng chưa có dòng trạng thái (`NULL`) được tính
   * vào **chưa gửi** để `tong = chua_gui + cho_duyet + da_duyet + dinh_chi`.
   */
  countByKhuTang: async (ksMa) => {
    const { rows } = await db.query(
      `SELECT k.khu_ma, k.khu_ten, t.tang_stt, t.tang_ten, t.thu_tu,
              COUNT(*)::int AS tong,
              COUNT(*) FILTER (WHERE tt.ttdp_ma IS NULL OR tt.ttdp_ma = 'TTDP01')::int AS chua_gui,
              COUNT(*) FILTER (WHERE tt.ttdp_ma = 'TTDP02')::int AS cho_duyet,
              COUNT(*) FILTER (WHERE tt.ttdp_ma = 'TTDP03')::int AS da_duyet,
              COUNT(*) FILTER (WHERE tt.ttdp_ma = 'TTDP04')::int AS dinh_chi
         FROM ${TABLE} p
         JOIN tang t ON t.tang_stt = p.tang_stt
         JOIN khu k ON k.khu_ma = t.khu_ma
         ${EFFECTIVE_STATUS_JOIN}
        WHERE k.ks_ma = $1
        GROUP BY k.khu_ma, k.khu_ten, t.tang_stt, t.tang_ten, t.thu_tu
        ORDER BY k.khu_ten ASC, t.thu_tu ASC, t.tang_ten ASC
        LIMIT 1000`,
      [ksMa]
    );
    return rows;
  },

  /**
   * Số liệu kiểm tra hồ sơ phòng trước khi gửi duyệt (`UC-KS-PHONG-01` §3):
   * mã danh mục/ngành/loại phòng + số tiện nghi, số tiện nghi có ảnh,
   * số khung giờ có giá mặc định đang hiệu lực tại `ngayXem`.
   */
  getHoSo: async (id, ngayXem) => {
    const { rows } = await db.query(
      `SELECT p.phong_ma, p.dmp_ma, p.lp_ma, p.ndv_ma,
              (SELECT COUNT(*)::int
                 FROM tiennghi_phong tp
                WHERE tp.phong_ma = p.phong_ma) AS so_tien_nghi,
              (SELECT COUNT(*)::int
                 FROM hinhanhphong hp
                WHERE hp.phong_ma = p.phong_ma
                  AND hp.haphong_link IS NOT NULL
                  AND hp.haphong_link <> '')
              + (SELECT COUNT(*)::int
                   FROM tiennghi_phong tp
                  WHERE tp.phong_ma = p.phong_ma
                    AND tp.pha_link IS NOT NULL
                    AND tp.pha_link <> '') AS so_anh,
              (SELECT COUNT(*)::int
                 FROM gia_phong g
                WHERE g.phong_ma = p.phong_ma
                  AND g.gp_ten_dot = 'MẶC ĐỊNH'
                  AND g.gp_giathue > 0
                  AND (g.gp_ngaybatdau IS NULL OR g.gp_ngaybatdau <= $2)
                  AND (g.gp_ngayketthuc IS NULL OR g.gp_ngayketthuc >= $2)) AS so_gia
         FROM ${TABLE} p
        WHERE p.phong_ma = $1`,
      [id, ngayXem]
    );
    return rows[0] || null;
  },

  /** Một phòng kèm trạng thái duyệt hiệu lực + thông tin khu (kiểm sở hữu bằng `ks_ma`). */
  getDetail: async (id) => {
    const { rows } = await db.query(
      `SELECT p.*, t.tang_ten, k.khu_ma, k.khu_ten, k.ks_ma, dmp.dmp_ten,
              tt.ttdp_ma, tt.ttdp_ten, tt.thoigian, tt.yeu_cau_ks, tt.phan_hoi_san
         FROM ${TABLE} p
         JOIN tang t ON p.tang_stt = t.tang_stt
         JOIN khu k ON t.khu_ma = k.khu_ma
         LEFT JOIN danhmucphong dmp ON p.dmp_ma = dmp.dmp_ma
         ${EFFECTIVE_STATUS_JOIN}
        WHERE p.phong_ma = $1`,
      [id]
    );
    return mapPhongDienTich(rows[0] || null);
  },

  /** Các phòng cùng nhóm (đại diện + phòng vật lý), đại diện đứng đầu. */
  getGroupRooms: async (nhomPhongMa) => {
    const { rows } = await db.query(
      `SELECT p.phong_ma, p.phong_ten, p.phong_so, p.phong_succhua, p.phong_dientich, p.tang_stt,
              p.dmp_ma, p.lp_ma, p.ndv_ma, p.is_dai_dien, p.nhom_phong_ma,
              dmp.dmp_ten, tt.ttdp_ma, tt.ttdp_ten
         FROM ${TABLE} p
         LEFT JOIN danhmucphong dmp ON p.dmp_ma = dmp.dmp_ma
         ${EFFECTIVE_STATUS_JOIN}
        WHERE p.nhom_phong_ma = $1
        ORDER BY p.is_dai_dien DESC, p.phong_so ASC NULLS LAST, p.phong_ten ASC`,
      [nhomPhongMa]
    );
    return rows.map(mapPhongDienTich);
  },

  /** Phòng thuộc khách sạn đang đăng nhập (BE-AUTH-10). */
  findOwned: async (id, ksMa, client = db) => {
    const { rows } = await client.query(
      `SELECT p.*, k.ks_ma,
              (SELECT r.phong_ma
                 FROM phong r
                WHERE r.nhom_phong_ma = p.nhom_phong_ma
                  AND r.is_dai_dien = TRUE
                LIMIT 1) AS dai_dien_ma
         FROM ${TABLE} p
         JOIN tang t ON t.tang_stt = p.tang_stt
         JOIN khu k ON k.khu_ma = t.khu_ma
        WHERE p.phong_ma = $1 AND k.ks_ma = $2`,
      [id, ksMa]
    );
    return mapPhongDienTich(rows[0] || null);
  },

  /** Tầng thuộc khách sạn đang đăng nhập. */
  findOwnedTang: async (tangStt, ksMa, client = db) => {
    const { rows } = await client.query(
      `SELECT t.tang_stt, t.tang_ten, k.khu_ma, k.ks_ma
         FROM tang t
         JOIN khu k ON k.khu_ma = t.khu_ma
        WHERE t.tang_stt = $1 AND k.ks_ma = $2`,
      [tangStt, ksMa]
    );
    return rows[0] || null;
  },

  getRoomGroup: async (id, client = db) => {
    const { rows } = await client.query(
      `SELECT p.phong_ma, p.is_dai_dien, p.nhom_phong_ma,
              (SELECT r.phong_ma
                 FROM phong r
                WHERE r.nhom_phong_ma = p.nhom_phong_ma
                  AND r.is_dai_dien = TRUE
                LIMIT 1) AS dai_dien_ma
         FROM phong p
        WHERE p.phong_ma = $1`,
      [id]
    );
    return rows[0] || null;
  },

  getGroupRoomIds: async (nhomPhongMa, client = db) => {
    const { rows } = await client.query(
      'SELECT phong_ma FROM phong WHERE nhom_phong_ma = $1 ORDER BY phong_ma ASC',
      [nhomPhongMa]
    );
    return rows.map((row) => row.phong_ma);
  },

  countChildren: async (nhomPhongMa, client = db) => {
    const { rows } = await client.query(
      `SELECT COUNT(*)::int AS total FROM phong
        WHERE nhom_phong_ma = $1 AND is_dai_dien = false`,
      [nhomPhongMa]
    );
    return rows[0].total;
  },

  /**
   * Tên phòng đã tồn tại trong khách sạn chưa (so khớp không phân biệt hoa thường).
   *
   * CSDL còn trigger `trg_check_duplicate_room_name` chặn trùng `phong_ten` theo khách sạn;
   * service kiểm trước để trả `409` thay vì để PostgreSQL ném lỗi `500`.
   * @param {string[]} names
   */
  findDuplicateNames: async (ksMa, names, excludePhongMa = null) => {
    if (!names.length) return [];
    const params = [ksMa, names.map((name) => name.toLowerCase())];
    let extra = '';
    if (excludePhongMa) {
      params.push(excludePhongMa);
      extra = ` AND p.phong_ma <> $3`;
    }

    const { rows } = await db.query(
      `SELECT p.phong_ten
         FROM phong p
         JOIN tang t ON p.tang_stt = t.tang_stt
         JOIN khu k ON t.khu_ma = k.khu_ma
        WHERE k.ks_ma = $1 AND LOWER(p.phong_ten) = ANY($2)${extra}
        ORDER BY p.phong_ten ASC`,
      params
    );
    return rows.map((row) => row.phong_ten);
  },

  /**
   * Số phòng đã tồn tại trong khách sạn chưa (so khớp không phân biệt hoa thường).
   *
   * `phong` không có `ks_ma` nên không đặt được unique index theo khách sạn;
   * ràng buộc "mỗi số phòng dùng một lần trong khách sạn" kiểm ở service
   * (`UC-KS-PHONG-03` §5).
   * @param {string[]} soPhongs
   */
  findDuplicatePhongSo: async (ksMa, soPhongs, excludePhongMa = null) => {
    if (!soPhongs.length) return [];
    const params = [ksMa, soPhongs.map((so) => so.toLowerCase())];
    let extra = '';
    if (excludePhongMa) {
      params.push(excludePhongMa);
      extra = ` AND p.phong_ma <> $3`;
    }

    const { rows } = await db.query(
      `SELECT p.phong_so
         FROM phong p
         JOIN tang t ON p.tang_stt = t.tang_stt
         JOIN khu k ON t.khu_ma = k.khu_ma
        WHERE k.ks_ma = $1 AND LOWER(p.phong_so) = ANY($2)${extra}
        ORDER BY p.phong_so ASC`,
      params
    );
    return rows.map((row) => row.phong_so);
  },

  insert: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO ${TABLE}
         (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, tang_stt, dmp_ma, lp_ma, ndv_ma, is_dai_dien, nhom_phong_ma)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        data.phong_ma,
        data.phong_ten,
        data.phong_so ?? null,
        data.phong_succhua ?? null,
        data.phong_dientich ?? null,
        data.tang_stt,
        data.dmp_ma ?? null,
        data.lp_ma ?? null,
        data.ndv_ma,
        data.is_dai_dien ?? false,
        data.nhom_phong_ma ?? null,
      ]
    );
    return mapPhongDienTich(rows[0]);
  },

  update: async (id, data, client = db) => {
    const { rows } = await client.query(
      `UPDATE ${TABLE}
          SET phong_ten = $1, phong_so = $2, phong_succhua = $3, phong_dientich = $4,
              dmp_ma = $5, lp_ma = $6, ndv_ma = $7
        WHERE phong_ma = $8
        RETURNING *`,
      [
        data.phong_ten,
        data.phong_so ?? null,
        data.phong_succhua ?? null,
        data.phong_dientich ?? null,
        data.dmp_ma ?? null,
        data.lp_ma ?? null,
        data.ndv_ma,
        id,
      ]
    );
    return mapPhongDienTich(rows[0] || null);
  },

  /** Cập nhật thuộc tính chung cho cả nhóm phòng (dùng khi sửa phòng đại diện). */
  updateGroup: async (nhomPhongMa, data, client = db) => {
    const { rows } = await client.query(
      `UPDATE ${TABLE}
          SET phong_succhua = $1, phong_dientich = $2, dmp_ma = $3, lp_ma = $4, ndv_ma = $5
        WHERE nhom_phong_ma = $6
        RETURNING *`,
      [
        data.phong_succhua ?? null,
        data.phong_dientich ?? null,
        data.dmp_ma ?? null,
        data.lp_ma ?? null,
        data.ndv_ma,
        nhomPhongMa,
      ]
    );
    return rows.map(mapPhongDienTich);
  },

  /** Tên hiển thị + số phòng riêng của một phòng (phòng đại diện sửa riêng, không lan sang phòng con). */
  updateIdentity: async (id, { phong_ten, phong_so }, client = db) => {
    await client.query('UPDATE phong SET phong_ten = $1, phong_so = $2 WHERE phong_ma = $3', [
      phong_ten,
      phong_so ?? null,
      id,
    ]);
  },

  /** Danh sách trạng thái duyệt đã ghi của phòng, mới nhất trước. */
  getLatestStatus: async (id, client = db) => {
    const { rows } = await client.query(
      `SELECT ttdp_ma FROM chi_tiet_tt_duyet_phong
        WHERE phong_ma = $1
        ORDER BY thoigian DESC, id DESC
        LIMIT 1`,
      [id]
    );
    return rows[0]?.ttdp_ma || null;
  },

  insertStatus: async ({ phong_ma, ttdp_ma, yeu_cau_ks = null }, client = db) => {
    await client.query(
      `INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, yeu_cau_ks)
       VALUES ($1, $2, $3)`,
      [phong_ma, ttdp_ma, yeu_cau_ks]
    );
  },

  /**
   * Quy các phòng về phòng đại diện của nhóm (phòng độc lập giữ nguyên).
   * Dùng trước khi ghi trạng thái để chỉ phòng đại diện có bản ghi trạng thái.
   */
  resolveRepresentatives: async (phongMas, client = db) => {
    if (!phongMas.length) return [];
    const { rows } = await client.query(
      `SELECT DISTINCT COALESCE(
                (SELECT r.phong_ma
                   FROM phong r
                  WHERE r.nhom_phong_ma = p.nhom_phong_ma
                    AND r.is_dai_dien = TRUE
                  LIMIT 1),
                p.phong_ma) AS phong_ma
         FROM phong p
        WHERE p.phong_ma = ANY($1)`,
      [phongMas]
    );
    return rows.map((row) => row.phong_ma);
  },

  /**
   * Ánh xạ từng phòng sang phòng đại diện của nhóm (phòng độc lập ⇒ chính nó).
   * Dùng khi cần biết mỗi phòng được chọn thực sự đọc tiện nghi từ phòng nào.
   */
  mapRepresentatives: async (phongMas, client = db) => {
    if (!phongMas.length) return [];
    const { rows } = await client.query(
      `SELECT p.phong_ma, p.phong_ten,
              COALESCE(
                (SELECT r.phong_ma
                   FROM phong r
                  WHERE r.nhom_phong_ma = p.nhom_phong_ma
                    AND r.is_dai_dien = TRUE
                  LIMIT 1),
                p.phong_ma) AS dai_dien_ma
         FROM phong p
        WHERE p.phong_ma = ANY($1)
        ORDER BY p.phong_ten ASC`,
      [phongMas]
    );
    return rows;
  },

  /** Mở rộng danh sách phòng: phòng đại diện ⇒ cả nhóm. */
  expandRoomList: async (phongMas, client = db) => {    if (!phongMas.length) return [];
    const { rows } = await client.query(
      `SELECT phong_ma FROM phong
        WHERE nhom_phong_ma IN (
                SELECT nhom_phong_ma FROM phong
                 WHERE phong_ma = ANY($1) AND is_dai_dien = true
              )
           OR phong_ma = ANY($1)`,
      [phongMas]
    );
    return [...new Set(rows.map((row) => row.phong_ma))];
  },

  /** Chỉ giữ các phòng thực sự thuộc khách sạn đang đăng nhập (BE-AUTH-10). */
  filterOwned: async (phongMas, ksMa, client = db) => {
    if (!phongMas.length) return [];
    const { rows } = await client.query(
      `SELECT p.phong_ma
         FROM phong p
         JOIN tang t ON t.tang_stt = p.tang_stt
         JOIN khu k ON k.khu_ma = t.khu_ma
        WHERE p.phong_ma = ANY($1) AND k.ks_ma = $2`,
      [phongMas, ksMa]
    );
    return rows.map((row) => row.phong_ma);
  },

  /** Phòng đã có tiện nghi này chưa. */
  existsTienNghi: async (phongMa, tnMa, client = db) => {
    const { rows } = await client.query(
      'SELECT 1 FROM tiennghi_phong WHERE phong_ma = $1 AND tn_ma = $2 LIMIT 1',
      [phongMa, tnMa]
    );
    return rows.length > 0;
  },

  deleteRelated: async (phongMas, client = db) => {
    await client.query('DELETE FROM chi_tiet_tt_duyet_phong WHERE phong_ma = ANY($1)', [phongMas]);
    await client.query('DELETE FROM gia_phong WHERE phong_ma = ANY($1)', [phongMas]);
    await client.query('DELETE FROM tiennghi_phong WHERE phong_ma = ANY($1)', [phongMas]);
  },

  deleteMany: async (phongMas, client = db) => {
    const { rowCount } = await client.query('DELETE FROM phong WHERE phong_ma = ANY($1)', [phongMas]);
    return rowCount;
  },
};

module.exports = PhongModel;
