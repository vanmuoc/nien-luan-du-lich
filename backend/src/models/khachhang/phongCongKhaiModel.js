// src/models/khachhang/phongCongKhaiModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');
const { WHERE_PHONG_CONG_KHAI } = require('../../shared/utils/phongCongKhai');
const { dangVoHieu } = require('../../shared/utils/phongVohieu');

const TABLE = 'phong';

/**
 * Phòng công khai (UC-KH-PHONG-01 §2): phòng đại diện **hoặc** phòng độc lập, có trạng thái
 * duyệt mới nhất là `TTDP03` (Đã duyệt). Phòng vật lý của một nhóm còn phòng đại diện và phòng
 * chưa duyệt đều bị coi như không tồn tại với khách — quy tắc nằm ở
 * `shared/utils/phongCongKhai.js` để dùng chung với danh sách phòng của khách sạn và của sàn.
 */
const WHERE_CONG_KHAI = WHERE_PHONG_CONG_KHAI;

const FROM_CONG_KHAI = `
  FROM ${TABLE} p
  JOIN tang t ON t.tang_stt = p.tang_stt
  JOIN khu k ON k.khu_ma = t.khu_ma
  JOIN khachsan ks ON ks.ks_ma = k.ks_ma
  LEFT JOIN dia_chi dc ON dc.dc_ma = ks.dc_ma
  LEFT JOIN xa ON xa.xa_ma = dc.xa_ma
  LEFT JOIN tinh ON tinh.th_ma = xa.th_ma
  LEFT JOIN danhmucphong dmp ON dmp.dmp_ma = p.dmp_ma
  LEFT JOIN loaiphong lp ON lp.lp_ma = p.lp_ma`;

/**
 * Danh sách cột của **một phòng công khai**, dùng chung cho `/phong` và lưới phòng phân trang của
 * trang khách sạn (`/cong-khai/phong?ks=`) — một nguồn số liệu.
 */
const COT_CONG_KHAI = `
         p.phong_ma, p.phong_ten, p.phong_so, p.phong_succhua, p.phong_dientich, p.phong_danhgia,
         p.phong_luotxem, p.phong_luotthich, p.phong_luotmua,
         p.ndv_ma, p.dmp_ma,
         k.khu_ma, k.khu_ten,
         k.ks_ma, ks.ks_ten, ks.ks_sdt, ks.ks_danhgia,
         dc.dc_mota AS dia_chi, dc.dc_gps, xa.xa_ten, tinh.th_ten,
         dmp.dmp_ten, lp.lp_ten,
         (SELECT h.haphong_link
            FROM hinhanhphong h
           WHERE h.phong_ma = p.phong_ma
             AND h.haphong_link IS NOT NULL
             AND h.haphong_link <> ''
           ORDER BY h.haphong_anhchinh DESC, h.haphong_sothutu ASC NULLS LAST, h.haphong_ma ASC
           LIMIT 1) AS anh_chinh,
         (SELECT MIN(g.gp_giathue)
            FROM gia_phong g
           WHERE g.phong_ma = p.phong_ma
             AND g.gp_ten_dot = 'MẶC ĐỊNH'
             AND g.gp_giathue > 0
             AND (g.gp_ngaybatdau IS NULL OR g.gp_ngaybatdau <= CURRENT_DATE)
             AND (g.gp_ngayketthuc IS NULL OR g.gp_ngayketthuc >= CURRENT_DATE)) AS gia_tu,
         (SELECT COUNT(DISTINCT g.kg_ma)::int
            FROM gia_phong g
            JOIN phong_khung_gio kg ON kg.kg_ma = g.kg_ma AND kg.ks_ma = k.ks_ma
           WHERE g.phong_ma = p.phong_ma
             AND g.gp_ten_dot = 'MẶC ĐỊNH'
             AND g.gp_giathue > 0) AS so_khung_gio,
         (SELECT COUNT(*)::int
            FROM danhgiaphong dg
           WHERE dg.phong_ma = p.phong_ma) AS so_danh_gia`;

const SELECT_CONG_KHAI = `SELECT ${COT_CONG_KHAI} ${FROM_CONG_KHAI}`;

/**
 * Số phòng vật lý **đang mở bán** tại một ngày **và một khung giờ** — dùng kẹp trần bán thật
 * (`VH-05`, `VH-09`), cùng luật với `PhongDaDatModel.getPhongVatLyTheoPhongBan` (TON-01) nên
 * trần bán ở danh sách không lệch trần bán ở trang chi tiết và lúc tạo đơn.
 *
 * Phòng (hoặc nhóm có phòng đại diện) đang vô hiệu **đúng khung giờ đó** bị trừ khỏi số này,
 * nên vô hiệu một khung giờ chỉ hết suất ở khung đó — các khung khác vẫn bán bình thường.
 *
 * @param {string} bieuThucNgay biểu thức SQL ra `date` — ví dụ `CURRENT_DATE`, `d.ngay`
 * @param {string} bieuThucKhungGio biểu thức SQL ra mã khung giờ — ví dụ `g.kg_ma`
 * @returns {string} biểu thức vô hướng dùng được trong `SELECT`/`LEAST`
 */
function soPhongMoBanSql(bieuThucNgay = 'CURRENT_DATE', bieuThucKhungGio = null) {
  return `(SELECT COUNT(*)::int
           FROM phong v
          WHERE ((p.is_dai_dien IS TRUE
                  AND p.nhom_phong_ma IS NOT NULL
                  AND v.nhom_phong_ma = p.nhom_phong_ma
                  AND v.is_dai_dien IS NOT TRUE)
                 OR (p.is_dai_dien IS NOT TRUE AND v.phong_ma = p.phong_ma))
            AND NOT ${dangVoHieu('v', bieuThucNgay, bieuThucKhungGio)})`;
}

/**
 * Điều kiện “phòng còn bán được **mỗi ngày** trong `[nhan, tra)` ít nhất `soPhong` suất”.
 *
 * Dùng đúng quy tắc của luồng đặt phòng, không tạo nguồn số liệu thứ hai
 * (UC-KH-TIMKIEM-01 §5):
 * - mỗi (khung giờ, ngày) lấy **một** dòng giá `MẶC ĐỊNH` có `gp_giathue > 0` phủ ngày đó,
 *   chọn `gp_ngaybatdau` lớn nhất rồi `gp_id` lớn nhất — giống `chonDongGia`;
 * - trần bán = `min(so_luong, số phòng vật lý đang mở bán **của đúng khung giờ đó**)` — giống
 *   `tranBanThucTe`; khung giờ không còn phòng mở bán rơi vào nhánh `ELSE` (giữ trần khai) nên
 *   **không** làm nhóm rớt khỏi kết quả tìm kiếm — nhóm vẫn hiện với `con_lai = 0` (“Hết”) ở
 *   trang chi tiết, đúng `VH-11` (chỉ ẩn nhóm khi **mọi** khung giờ đều vô hiệu);
 * - còn lại = `GREATEST(trần − ptn_daban, 0)` — giống `conLaiPhong`;
 * - ngày không có dòng giá, hoặc mọi khung giờ của ngày đều không đủ `soPhong` ⇒ không đạt.
 *
 * @param {number} pNhan chỉ số tham số `$` của ngày nhận
 * @param {number} pTra chỉ số tham số `$` của ngày trả (không tính ngày này)
 * @param {number} pPhong chỉ số tham số `$` của số phòng cần
 */
function whereConPhong(pNhan, pTra, pPhong) {
  return `NOT EXISTS (
           SELECT 1
             FROM generate_series($${pNhan}::date, $${pTra}::date - 1, INTERVAL '1 day') AS d(ngay)
            WHERE NOT EXISTS (
              SELECT 1
                FROM (
                  SELECT DISTINCT ON (g.kg_ma) g.kg_ma, g.so_luong
                    FROM gia_phong g
                   WHERE g.phong_ma = p.phong_ma
                     AND g.gp_ten_dot = 'MẶC ĐỊNH'
                     AND g.gp_giathue > 0
                     AND (g.gp_ngaybatdau IS NULL OR g.gp_ngaybatdau <= d.ngay)
                     AND (g.gp_ngayketthuc IS NULL OR g.gp_ngayketthuc >= d.ngay)
                   ORDER BY g.kg_ma, g.gp_ngaybatdau DESC NULLS LAST, g.gp_id DESC
                ) g
                LEFT JOIN phong_ton_ngay tn
                  ON tn.phong_ma = p.phong_ma
                 AND tn.kg_ma = g.kg_ma
                 AND tn.ptn_ngay = d.ngay
                LEFT JOIN LATERAL (SELECT ${soPhongMoBanSql('d.ngay', 'g.kg_ma')} AS so_phong) vl ON TRUE
               WHERE GREATEST(
                       (CASE WHEN vl.so_phong > 0
                             THEN LEAST(COALESCE(g.so_luong, 1), vl.so_phong)
                             ELSE COALESCE(g.so_luong, 1) END)
                       - COALESCE(tn.ptn_daban, 0), 0) >= $${pPhong}
            )
         )`;
}


/**
 * `dichvuks` không có cột `ks_ma`: dịch vụ thuộc một khách sạn khi nó đang phục vụ **ít nhất một khu**
 * của khách sạn đó (`dichvuks_khu → khu.ks_ma`). Một dịch vụ phục vụ nhiều khu vẫn chỉ là **một**
 * dòng ở danh sách công khai (dùng `EXISTS`, không `JOIN` để không nhân dòng).
 */
const WHERE_DICH_VU_THUOC_KS = `EXISTS (
         SELECT 1
           FROM dichvuks_khu dk
           JOIN khu ku ON ku.khu_ma = dk.khu_ma
          WHERE dk.dvks_ma = v.dvks_ma
            AND ku.ks_ma = $1
       )`;

/** Giá dịch vụ khách sạn nhận = mốc mới nhất đã tới thời điểm hiện tại; chưa có mốc ⇒ `NULL`. */
const GIA_DICH_VU_MOI_NHAT = `
         LEFT JOIN LATERAL (
           SELECT g2.gdv_gia
             FROM gia_dich_vu g2
            WHERE g2.dvks_ma = v.dvks_ma
              AND (g2.gdv_thoidiem IS NULL OR g2.gdv_thoidiem <= NOW())
            ORDER BY g2.gdv_thoidiem DESC NULLS LAST, g2.gdv_ma DESC
            LIMIT 1
         ) g ON TRUE`;

/** Ảnh chính của dịch vụ (ảnh chính trước, rồi `sothutu`, rồi mã). */
const ANH_CHINH_DICH_VU = `
         (SELECT h.dvksha_link
            FROM dichvuks_hinhanh h
           WHERE h.dvks_ma = v.dvks_ma
             AND h.dvksha_link IS NOT NULL
             AND h.dvksha_link <> ''
           ORDER BY h.dvksha_anhchinh DESC, h.dvksha_sothutu ASC NULLS LAST, h.dvksha_ma ASC
           LIMIT 1) AS anh_chinh`;

/**
 * Dữ liệu phòng/dịch vụ cho khách xem (chỉ đọc). Chỉ SQL + map row (BE-MD-01).
 */
const PhongCongKhaiModel = {
  /**
   * Danh sách phòng công khai, phân trang phía server (PERF-07).
   *
   * `ks`/`dmp` là filter của trang khách sạn (UC-KH-KHACHSAN-01 §4) — kết hợp AND với `q` và `tinh`.
   * `nhan`/`tra`/`soPhong`/`soNguoi` là bộ lọc thanh tìm kiếm (UC-KH-TIMKIEM-01 §5):
   * - `nhan`+`tra`: mỗi ngày trong `[nhan, tra)` phải còn ít nhất `soPhong` suất của **một** khung giờ;
   * - `soNguoi`: `phong_succhua × soPhong >= soNguoi` (soPhong mặc định 1).
   *
   * @param {{limit:number, offset:number, q?:string|null, tinh?:string|null,
   *          ks?:string|null, dmp?:string|null, nhan?:string|null, tra?:string|null,
   *          soPhong?:number|null, soNguoi?:number|null}} paging
   */
  listCongKhai: async ({ limit, offset, q, tinh, ks, dmp, nhan, tra, soPhong, soNguoi }) => {
    const params = [];
    const clauses = [WHERE_CONG_KHAI];

    const keyword = likePattern(q);
    if (keyword) {
      params.push(keyword);
      clauses.push(
        `(p.phong_ten ILIKE $${params.length} OR p.phong_so ILIKE $${params.length} OR ks.ks_ten ILIKE $${params.length})`
      );
    }
    if (tinh) {
      params.push(tinh);
      clauses.push(`tinh.th_ma = $${params.length}`);
    }
    if (ks) {
      params.push(ks);
      clauses.push(`ks.ks_ma = $${params.length}`);
    }
    if (dmp) {
      params.push(dmp);
      clauses.push(`p.dmp_ma = $${params.length}`);
    }

    const soPhongCan = Math.max(1, Number(soPhong) || 1);

    if (nhan && tra) {
      params.push(nhan);
      const pNhan = params.length;
      params.push(tra);
      const pTra = params.length;
      params.push(soPhongCan);
      clauses.push(whereConPhong(pNhan, pTra, params.length));
    }

    if (soNguoi) {
      params.push(soNguoi);
      const pNguoi = params.length;
      params.push(soPhongCan);
      clauses.push(`p.phong_succhua * $${params.length} >= $${pNguoi}`);
    }

    const where = `WHERE ${clauses.join(' AND ')}`;

    const [items, count] = await Promise.all([
      db.query(
        `${SELECT_CONG_KHAI}
         ${where}
         ORDER BY ks.ks_ten ASC, p.phong_ten ASC, p.phong_ma ASC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
      db.query(`SELECT COUNT(*)::int AS total ${FROM_CONG_KHAI} ${where}`, params),
    ]);

    return { items: items.rows, total: count.rows[0].total };
  },

  /** Khách sạn có tồn tại (để trả `404` trước khi đọc danh sách con). */
  existsKhachSan: async (ksMa) => {
    const { rows } = await db.query('SELECT 1 FROM khachsan WHERE ks_ma = $1', [ksMa]);
    return rows.length > 0;
  },

  /**
   * Khách sạn cho trang công khai (UC-KH-KHACHSAN-01 §5): liên hệ + địa chỉ + số phòng/dịch vụ
   * đang bán.
   *
   * `anh_bia_hks` là **ảnh chính** khách sạn tự tải lên (`hinhanhkhachsan`); khách sạn chưa có ảnh
   * thì service rơi về `anh_bia_phong` (ảnh phòng công khai đầu tiên) để bìa không trống.
   * `null` khi khách sạn không tồn tại.
   */
  findKhachSanCongKhai: async (ksMa) => {
    const { rows } = await db.query(
      `SELECT ks.ks_ma, ks.ks_ten, ks.ks_sdt, ks.ks_danhgia,
              dc.dc_mota AS dia_chi, dc.dc_gps, xa.xa_ten, tinh.th_ten,
              (SELECT COUNT(*)::int
                 FROM phong p
                 JOIN tang t ON t.tang_stt = p.tang_stt
                 JOIN khu k ON k.khu_ma = t.khu_ma
                WHERE k.ks_ma = ks.ks_ma
                  AND ${WHERE_CONG_KHAI}) AS so_phong_dang_ban,
              (SELECT COUNT(*)::int
                 FROM dichvuks v
                WHERE ${WHERE_DICH_VU_THUOC_KS}) AS so_dich_vu,
              (SELECT h.haks_link
                 FROM hinhanhkhachsan h
                WHERE h.ks_ma = ks.ks_ma
                  AND h.haks_link IS NOT NULL
                  AND h.haks_link <> ''
                ORDER BY h.haks_anhchinh DESC NULLS LAST,
                         h.haks_sothutu ASC NULLS LAST, h.haks_ma ASC
                LIMIT 1) AS anh_bia_hks,
              (SELECT h.haphong_link
                 FROM hinhanhphong h
                 JOIN phong p ON p.phong_ma = h.phong_ma
                 JOIN tang t ON t.tang_stt = p.tang_stt
                 JOIN khu k ON k.khu_ma = t.khu_ma
                WHERE k.ks_ma = ks.ks_ma
                  AND h.haphong_link IS NOT NULL
                  AND h.haphong_link <> ''
                  AND ${WHERE_CONG_KHAI}
                ORDER BY p.phong_ten ASC, p.phong_ma ASC,
                         h.haphong_anhchinh DESC, h.haphong_sothutu ASC NULLS LAST, h.haphong_ma ASC
                LIMIT 1) AS anh_bia_phong
         FROM khachsan ks
         LEFT JOIN dia_chi dc ON dc.dc_ma = ks.dc_ma
         LEFT JOIN xa ON xa.xa_ma = dc.xa_ma
         LEFT JOIN tinh ON tinh.th_ma = xa.th_ma
        WHERE ks.ks_ma = $1`,
      [ksMa]
    );
    return rows[0] || null;
  },

  /**
   * Thư viện ảnh giới thiệu của khách sạn (ảnh chính trước, rồi thứ tự khách sạn đặt).
   * Trả mảng rỗng khi khách sạn chưa tải ảnh nào.
   */
  getAnhKhachSan: async (ksMa) => {
    const { rows } = await db.query(
      `SELECT haks_ma, haks_link, haks_mota, haks_anhchinh, haks_sothutu
         FROM hinhanhkhachsan
        WHERE ks_ma = $1
          AND haks_link IS NOT NULL
          AND haks_link <> ''
        ORDER BY haks_anhchinh DESC NULLS LAST, haks_sothutu ASC NULLS LAST, haks_ma ASC
        LIMIT 50`,
      [ksMa]
    );
    return rows;
  },

  /**
   * Danh mục phòng **của khách sạn** kèm số phòng công khai của từng danh mục (bộ lọc lưới phòng).
   * Danh mục 0 phòng vẫn trả về (service tự ẩn) để quy tắc ẩn nằm một chỗ ở tầng service.
   */
  getDanhMucCongKhai: async (ksMa) => {
    const { rows } = await db.query(
      `SELECT dmp.dmp_ma, dmp.dmp_ten, dmp.dmp_mota, dmp.dmp_icon, dmp.dmp_danhgia,
              (SELECT COUNT(*)::int
                 FROM phong p
                 JOIN tang t ON t.tang_stt = p.tang_stt
                 JOIN khu k ON k.khu_ma = t.khu_ma
                WHERE p.dmp_ma = dmp.dmp_ma
                  AND k.ks_ma = dmp.ks_ma
                  AND ${WHERE_CONG_KHAI}) AS so_phong
         FROM danhmucphong dmp
        WHERE dmp.ks_ma = $1
        ORDER BY dmp.dmp_ten ASC, dmp.dmp_ma ASC
        LIMIT 100`,
      [ksMa]
    );
    return rows;
  },

  /**
   * Danh mục dịch vụ **của khách sạn** kèm số dịch vụ công khai thuộc danh mục (bộ lọc tab Dịch vụ).
   * Dịch vụ chưa xếp danh mục (`dichvuks.dmdvks_ma IS NULL`) không thuộc danh mục nào nên chỉ hiện ở
   * mục “Tất cả” — service ghi rõ trong `so_dich_vu` của khách sạn.
   */
  getDanhMucDichVuCongKhai: async (ksMa) => {
    const { rows } = await db.query(
      `SELECT d.dmdvks_ma, d.dmdvks_ten, d.dmdvks_icon,
              (SELECT COUNT(*)::int
                 FROM dichvuks v
                WHERE v.dmdvks_ma = d.dmdvks_ma
                  AND EXISTS (
                    SELECT 1
                      FROM dichvuks_khu dk
                      JOIN khu ku ON ku.khu_ma = dk.khu_ma
                     WHERE dk.dvks_ma = v.dvks_ma
                       AND ku.ks_ma = d.ks_ma
                  )) AS so_dich_vu
         FROM danhmucdichvuks d
        WHERE d.ks_ma = $1
        ORDER BY d.dmdvks_ten ASC, d.dmdvks_ma ASC
        LIMIT 100`,
      [ksMa]
    );
    return rows;
  },

  /**
   * Dịch vụ công khai của một khách sạn, phân trang phía server (UC-KH-KHACHSAN-01 §4).
   *
   * @param {{ksMa:string, dmdvks?:string|null, limit:number, offset:number}} paging
   */
  listDichVuCongKhai: async ({ ksMa, dmdvks, limit, offset }) => {
    const params = [ksMa];
    const clauses = [WHERE_DICH_VU_THUOC_KS];

    if (dmdvks) {
      params.push(dmdvks);
      clauses.push(`v.dmdvks_ma = $${params.length}`);
    }

    const where = `WHERE ${clauses.join(' AND ')}`;

    const [items, count] = await Promise.all([
      db.query(
        `SELECT v.dvks_ma, v.dvks_ten, v.dvks_mota, v.ndv_ma, v.dmdvks_ma,
                d.dmdvks_ten, d.dmdvks_icon,
                v.dvks_khunggiobatdauphucvu::text AS gio_bat_dau,
                v.dvks_khunggiothoiphucvu::text AS gio_ket_thuc,
                v.dvks_soluotphucphutoidatrongngay,
                ${ANH_CHINH_DICH_VU},
                g.gdv_gia AS gia
           FROM dichvuks v
           LEFT JOIN danhmucdichvuks d ON d.dmdvks_ma = v.dmdvks_ma
           ${GIA_DICH_VU_MOI_NHAT}
          ${where}
          ORDER BY d.dmdvks_ten ASC NULLS LAST, v.dvks_ten ASC, v.dvks_ma ASC
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
      db.query(`SELECT COUNT(*)::int AS total FROM dichvuks v ${where}`, params),
    ]);

    return { items: items.rows, total: count.rows[0].total };
  },

  /** Một phòng công khai; `null` khi không tồn tại hoặc chưa duyệt. */
  findCongKhai: async (phongMa) => {
    const { rows } = await db.query(
      `${SELECT_CONG_KHAI}
        WHERE ${WHERE_CONG_KHAI} AND p.phong_ma = $1`,
      [phongMa]
    );
    return rows[0] || null;
  },

  /** Ảnh phòng: ảnh chính đứng đầu, sau đó theo thứ tự. */
  getAnhPhong: async (phongMa) => {
    const { rows } = await db.query(
      `SELECT haphong_ma, haphong_link, haphong_mota, haphong_anhchinh, haphong_sothutu
         FROM hinhanhphong
        WHERE phong_ma = $1
          AND haphong_link IS NOT NULL
          AND haphong_link <> ''
        ORDER BY haphong_anhchinh DESC, haphong_sothutu ASC NULLS LAST, haphong_ma ASC
        LIMIT 50`,
      [phongMa]
    );
    return rows;
  },

  /**
   * Ảnh của **nhiều phòng trong một trang** danh sách (UC-KH-PHONG-01 §5, chốt 15/12/2026) — một
   * truy vấn cho cả trang thay vì gọi `getAnhPhong` từng phòng (`PERF-07`).
   *
   * `ROW_NUMBER()` giới hạn 50 ảnh/phòng; thứ tự trong mỗi phòng giống `getAnhPhong` (ảnh chính
   * trước, rồi `sothutu`, rồi mã) để ảnh đầu của thẻ phòng trùng ảnh đầu trang chi tiết.
   */
  getAnhPhongTheoDanhSach: async (phongMaList = []) => {
    if (!Array.isArray(phongMaList) || phongMaList.length === 0) return [];

    const { rows } = await db.query(
      `SELECT phong_ma, haphong_link, haphong_mota, haphong_anhchinh
         FROM (
           SELECT phong_ma, haphong_link, haphong_mota, haphong_anhchinh,
                  ROW_NUMBER() OVER (
                    PARTITION BY phong_ma
                    ORDER BY haphong_anhchinh DESC, haphong_sothutu ASC NULLS LAST, haphong_ma ASC
                  ) AS thu_tu
             FROM hinhanhphong
            WHERE phong_ma::text = ANY($1::text[])
              AND haphong_link IS NOT NULL
              AND haphong_link <> ''
         ) x
        WHERE thu_tu <= 50
        ORDER BY phong_ma ASC, thu_tu ASC`,
      [phongMaList]
    );
    return rows;
  },

  /**
   * Ảnh tiện nghi của **nhiều phòng trong một trang** danh sách — cùng mục đích với
   * `getAnhPhongTheoDanhSach`. Trả rows thô, mỗi ảnh một dòng, đã sắp đúng thứ tự hiển thị:
   * tiện nghi theo `tn_sothutu` rồi tên, trong mỗi tiện nghi ảnh chính trước.
   * Service gộp bằng `groupTienNghi` rồi dựng thư viện bằng `gomThuVienTheoPhong`.
   */
  getAnhTienNghiTheoDanhSach: async (phongMaList = []) => {
    if (!Array.isArray(phongMaList) || phongMaList.length === 0) return [];

    const { rows } = await db.query(
      `SELECT phong_ma, tn_ma, tn_ten, tn_mota,
              pha_ma, pha_link, pha_mota, pha_anhchinh, pha_sothutu
         FROM (
           SELECT tp.phong_ma, tp.tn_ma, tn.tn_ten, tn.tn_mota,
                  tp.pha_ma, tp.pha_link, tp.pha_mota, tp.pha_anhchinh, tp.pha_sothutu,
                  ROW_NUMBER() OVER (
                    PARTITION BY tp.phong_ma, tp.tn_ma
                    ORDER BY tp.pha_anhchinh DESC, tp.pha_sothutu ASC NULLS LAST, tp.pha_ma ASC
                  ) AS thu_tu_anh,
                  MIN(tp.tn_sothutu) OVER (PARTITION BY tp.phong_ma, tp.tn_ma) AS tn_thutu
             FROM tiennghi_phong tp
             JOIN tien_nghi tn ON tn.tn_ma = tp.tn_ma
            WHERE tp.phong_ma::text = ANY($1::text[])
              AND tp.pha_link IS NOT NULL
              AND tp.pha_link <> ''
         ) x
        WHERE thu_tu_anh <= 50
        ORDER BY phong_ma ASC, tn_thutu ASC NULLS LAST, tn_ten ASC, thu_tu_anh ASC`,
      [phongMaList]
    );
    return rows;
  },

  /**
   * Tiện nghi của phòng, **mỗi ảnh một dòng** (ảnh chính đứng đầu trong từng tiện nghi).
   *
   * `tiennghi_phong` có PK `(tn_ma, phong_ma, pha_ma)`: một tiện nghi có nhiều ảnh là nhiều dòng,
   * và một tiện nghi chưa có ảnh vẫn có dòng với `pha_link` rỗng. Model trả rows thô đã sắp thứ tự,
   * service gộp lại bằng `shared/utils/tienNghiCongKhai.groupTienNghi` (một mục mỗi `tn_ma`,
   * `anh_list` giữ đủ ảnh) — không gộp thì giao diện vẽ lặp cùng một tiện nghi và React báo trùng `key`.
   */
  getTienNghi: async (phongMa) => {
    const { rows } = await db.query(
      `SELECT tp.tn_ma, tn.tn_ten, tn.tn_mota,
              tp.pha_ma, tp.pha_link, tp.pha_mota, tp.pha_anhchinh, tp.pha_sothutu,
              tp.tn_sothutu
         FROM tiennghi_phong tp
         JOIN tien_nghi tn ON tn.tn_ma = tp.tn_ma
        WHERE tp.phong_ma = $1
        ORDER BY MIN(tp.tn_sothutu) OVER (PARTITION BY tp.tn_ma) ASC NULLS LAST, tn.tn_ten ASC,
                 tp.pha_anhchinh DESC, tp.pha_sothutu ASC NULLS LAST, tp.pha_ma ASC
        LIMIT 500`,
      [phongMa]
    );
    return rows;
  },

  /**
   * Khung giờ của khách sạn **đã có giá cho phòng này** (chốt 15/12/2026).
   *
   * `phong_khung_gio` thuộc khách sạn nên mọi phòng dùng chung danh sách khung; nhưng khách sạn
   * có thể chưa đặt giá cho một khung ở phòng nào đó. Khung **chưa từng có dòng giá** `MẶC ĐỊNH`
   * (`gp_giathue > 0`, bất kỳ ngày) không trả về ⇒ trang khách không vẽ cột toàn “Chưa có giá”.
   * Điều kiện xét **cả bảng**, không giới hạn 14 ngày: khung có giá nhưng ngoài cửa sổ đang xem
   * vẫn trả về (ô trong cửa sổ hiện “Chưa có giá”, đúng UC-KH-PHONG-01 §5).
   *
   * Đợt giá đặc biệt (`gp_ten_dot <> 'MẶC ĐỊNH'`) **không tính** vì `getGiaMacDinh` — nguồn duy
   * nhất của bảng giá khách — cũng chỉ đọc đợt mặc định.
   */
  getKhungGioCoGia: async (ksMa, phongMa) => {
    const { rows } = await db.query(
      `SELECT kg.kg_ma, kg.kg_ten,
              kg.kg_checkin::text AS kg_checkin, kg.kg_checkout::text AS kg_checkout
         FROM phong_khung_gio kg
        WHERE kg.ks_ma = $1
          AND EXISTS (
            SELECT 1
              FROM gia_phong g
             WHERE g.phong_ma = $2
               AND g.kg_ma = kg.kg_ma
               AND g.gp_ten_dot = 'MẶC ĐỊNH'
               AND g.gp_giathue > 0
          )
        ORDER BY kg.kg_checkin ASC, kg.kg_ma ASC
        LIMIT 50`,
      [ksMa, phongMa]
    );
    return rows;
  },

  /**
   * Dịch vụ mà một khu cung cấp (UC-KH-PHONG-02): đi qua bảng nối `dichvuks_khu`
   * nên một dịch vụ phục vụ nhiều khu sẽ hiện ở mọi khu đó.
   * `gia` = mốc mới nhất đã tới thời điểm hiện tại; chưa có mốc nào ⇒ `NULL`.
   */
  getDichVuTheoKhu: async (khuMa) => {
    const { rows } = await db.query(
      `SELECT v.dvks_ma, v.dvks_ten, v.dvks_mota, v.ndv_ma,
              d.dmdvks_ten, d.dmdvks_icon,
              v.dvks_khunggiobatdauphucvu::text AS gio_bat_dau,
              v.dvks_khunggiothoiphucvu::text AS gio_ket_thuc,
              v.dvks_soluotphucphutoidatrongngay,
              ${ANH_CHINH_DICH_VU},
              g.gdv_gia AS gia
         FROM dichvuks v
         JOIN dichvuks_khu dk ON dk.dvks_ma = v.dvks_ma
         LEFT JOIN danhmucdichvuks d ON d.dmdvks_ma = v.dmdvks_ma
         ${GIA_DICH_VU_MOI_NHAT}
        WHERE dk.khu_ma = $1
        ORDER BY d.dmdvks_ten ASC NULLS LAST, v.dvks_ten ASC, v.dvks_ma ASC
        LIMIT 100`,
      [khuMa]
    );
    return rows;
  },

  /**
   * Toàn bộ ảnh của **các dịch vụ** trong một danh sách mã (UC-KH-PHONG-02, UC-KH-KHACHSAN-01).
   *
   * Popup chi tiết dịch vụ của khách cần **tất cả** ảnh, không chỉ ảnh chính; gom một
   * truy vấn cho cả danh sách dịch vụ để không N+1. Ảnh chính đứng đầu, rồi `sothutu`.
   *
   * @param {string[]} dvksMaList mã các dịch vụ đang trả cho khách
   * @returns {Promise<Array>} `dvks_ma`, `link`, `mota`, `anhchinh`
   */
  getAnhDichVuTheoDanhSach: async (dvksMaList = []) => {
    if (!dvksMaList.length) return [];
    const { rows } = await db.query(
      `SELECT dvks_ma, dvksha_link AS link, dvksha_mota AS mota,
              dvksha_anhchinh AS anhchinh
         FROM dichvuks_hinhanh
        WHERE dvks_ma = ANY($1)
          AND dvksha_link IS NOT NULL
          AND dvksha_link <> ''
        ORDER BY dvksha_anhchinh DESC NULLS LAST,
                 dvksha_sothutu ASC NULLS LAST,
                 dvksha_ma ASC
        LIMIT 500`,
      [dvksMaList]
    );
    return rows;
  },

  /**
   * Các dòng giá mặc định phủ khoảng [tuNgay, denNgay].
   * Ngày trả về dạng chuỗi `YYYY-MM-DD` (TO_CHAR) để không lệch múi giờ.
   * `so_luong` là **trần bán** của (phòng, khung giờ) trong thời gian dòng giá có hiệu lực.
   */
  getGiaMacDinh: async (phongMa, tuNgay, denNgay) => {
    const { rows } = await db.query(
      `SELECT gp_id, kg_ma, gp_giathue, so_luong,
              TO_CHAR(gp_ngaybatdau, 'YYYY-MM-DD') AS ngay_bat_dau,
              TO_CHAR(gp_ngayketthuc, 'YYYY-MM-DD') AS ngay_ket_thuc
         FROM gia_phong
        WHERE phong_ma = $1
          AND gp_ten_dot = 'MẶC ĐỊNH'
          AND gp_giathue > 0
          AND (gp_ngaybatdau IS NULL OR gp_ngaybatdau <= $3)
          AND (gp_ngayketthuc IS NULL OR gp_ngayketthuc >= $2)
        ORDER BY kg_ma ASC, gp_ngaybatdau ASC NULLS FIRST, gp_id ASC
        LIMIT 500`,
      [phongMa, tuNgay, denNgay]
    );
    return rows;
  },

  /**
   * Số phòng **đã bán** theo (khung giờ, ngày) của một phòng (UC-KH-DATPHONG-03).
   * Thiếu dòng = chưa bán suất nào của (khung giờ, ngày) đó.
   */
  getTonPhong: async (phongMa, tuNgay, denNgay) => {
    const { rows } = await db.query(
      `SELECT kg_ma,
              TO_CHAR(ptn_ngay, 'YYYY-MM-DD') AS ngay,
              ptn_daban AS da_ban
         FROM phong_ton_ngay
        WHERE phong_ma = $1
          AND ptn_ngay BETWEEN $2 AND $3
        ORDER BY kg_ma ASC, ptn_ngay ASC
        LIMIT 5000`,
      [phongMa, tuNgay, denNgay]
    );
    return rows;
  },

  /**
   * Tổng / số phòng **đang mở bán** của nhóm theo từng **(khung giờ, ngày)** trong
   * `[tuNgay, denNgay]` — `VH-05`, `VH-09`: trang chi tiết phòng tính `con_lai` đúng ô,
   * không dùng một con số cho cả cửa sổ hay cho mọi khung giờ.
   *
   * @param {string} phongMa phòng bán được (đại diện nhóm hoặc phòng độc lập)
   * @param {string} tuNgay `YYYY-MM-DD`
   * @param {string} denNgay `YYYY-MM-DD`
   * @returns {Promise<Array<{ngay:string, kg_ma:string, so_phong_vat_ly:number,
   *   so_phong_mo_ban:number}>>}
   */
  getSoPhongTheoNgay: async (phongMa, tuNgay, denNgay) => {
    const { rows } = await db.query(
      `WITH ban AS (
         SELECT p.phong_ma, p.is_dai_dien, p.nhom_phong_ma, k.ks_ma
           FROM phong p
           JOIN tang t ON t.tang_stt = p.tang_stt
           JOIN khu k ON k.khu_ma = t.khu_ma
          WHERE p.phong_ma = $1
       ),
       v AS (
         SELECT v.phong_ma, v.nhom_phong_ma, v.is_dai_dien
           FROM phong v
           JOIN ban ON (ban.is_dai_dien IS TRUE
                        AND ban.nhom_phong_ma IS NOT NULL
                        AND v.nhom_phong_ma = ban.nhom_phong_ma
                        AND v.is_dai_dien IS NOT TRUE)
                   OR (ban.is_dai_dien IS NOT TRUE AND v.phong_ma = ban.phong_ma)
       )
       SELECT TO_CHAR(d.ngay, 'YYYY-MM-DD') AS ngay,
              kg.kg_ma,
              COUNT(v.phong_ma)::int AS so_phong_vat_ly,
              (COUNT(*) FILTER (
                 WHERE NOT ${dangVoHieu('v', 'd.ngay', 'kg.kg_ma')}
              ))::int AS so_phong_mo_ban
         FROM generate_series($2::date, $3::date, INTERVAL '1 day') AS d(ngay)
         CROSS JOIN v
         CROSS JOIN phong_khung_gio kg
        WHERE kg.ks_ma = (SELECT ks_ma FROM ban)
        GROUP BY d.ngay, kg.kg_ma
        ORDER BY d.ngay, kg.kg_ma
        LIMIT 3000`,
      [phongMa, tuNgay, denNgay]
    );
    return rows;
  },
};

module.exports = PhongCongKhaiModel;
