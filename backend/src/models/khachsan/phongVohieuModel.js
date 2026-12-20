// src/models/khachsan/phongVohieuModel.js
const db = require('../../config/db');
const {
  TTP_VO_HIEU,
  NGAY_VO_HIEU_KET_THUC,
  dangVoHieu,
  tuVoHieu,
} = require('../../shared/utils/phongVohieu');

/**
 * Đọc/ghi trạng thái **vô hiệu** của phòng (UC-KS-VOHIEU-01). Chỉ SQL + map row
 * (BE-MD-01); quyết định nghiệp vụ nằm ở `services/khachsan/phongVohieuService.js`.
 *
 * Mỗi lần vô hiệu = một dòng `chi_tiet_tt_phong` cho **từng khung giờ** (hoặc đúng một khung
 * giờ khi `kg_ma` được truyền), hiệu lực `[hôm nay, 9999-12-31]` (`VH-01`, `VH-09`). Mở lại =
 * xoá các dòng `TTP04` của đúng phòng (và đúng khung giờ nếu có).
 */
const PhongVohieuModel = {
  /**
   * Phòng cần đổi trạng thái, khoá dòng để hai lần bấm không ghi chồng.
   *
   * @param {object} client client trong transaction (BE-SV-03)
   * @param {string} ksMa
   * @param {string} phongMa
   */
  findPhong: async (client, ksMa, phongMa) => {
    const { rows } = await client.query(
      `SELECT p.phong_ma, p.phong_ten, p.phong_so, p.is_dai_dien, p.nhom_phong_ma,
              dai.phong_ma AS dai_dien_ma
         FROM phong p
         JOIN tang t ON t.tang_stt = p.tang_stt
         JOIN khu k ON k.khu_ma = t.khu_ma
         LEFT JOIN LATERAL (
           SELECT p2.phong_ma
             FROM phong p2
            WHERE p2.is_dai_dien IS TRUE
              AND p.nhom_phong_ma IS NOT NULL
              AND p2.nhom_phong_ma = p.nhom_phong_ma
            LIMIT 1
         ) dai ON TRUE
        WHERE k.ks_ma = $1
          AND p.phong_ma = $2
        LIMIT 1
        FOR UPDATE OF p`,
      [ksMa, phongMa]
    );
    return rows[0] || null;
  },

  /** Phòng vật lý của một nhóm (dùng để kiểm đơn còn hiệu lực trước khi vô hiệu). */
  getPhongVatLyCuaNhom: async (client, nhomPhongMa) => {
    if (!nhomPhongMa) return [];

    const { rows } = await client.query(
      `SELECT p.phong_ma
         FROM phong p
        WHERE p.nhom_phong_ma = $1
          AND p.is_dai_dien IS NOT TRUE
        ORDER BY p.phong_so NULLS LAST, p.phong_ma
        LIMIT 500`,
      [nhomPhongMa]
    );
    return rows.map((row) => row.phong_ma);
  },

  /**
   * Trạng thái vô hiệu **từng khung giờ** của khách sạn cho một phòng (`VH-09..VH-11`).
   * Mỗi dòng:
   * - `vo_hieu`: ô (phòng, khung giờ) đang vô hiệu, **gồm kế thừa** từ phòng đại diện;
   * - `tu_vo_hieu`: chính phòng có dòng `TTP04` của khung giờ đó;
   * - `nhom_vo_hieu`: phòng đại diện cùng nhóm có dòng `TTP04` của khung giờ đó.
   *
   * Một truy vấn cho cả phòng nên service không phải gọi lặp theo khung giờ (PERF-07).
   *
   * @param {object} client
   * @param {string} phongMa
   * @returns {Promise<Array<{kg_ma:string, kg_ten:string, vo_hieu:boolean,
   *   tu_vo_hieu:boolean, nhom_vo_hieu:boolean}>>}
   */
  getTinhTrangKhungGio: async (client, phongMa) => {
    const { rows } = await client.query(
      `SELECT kg.kg_ma, kg.kg_ten,
              ${dangVoHieu('p', 'CURRENT_DATE', 'kg.kg_ma')} AS vo_hieu,
              ${tuVoHieu('p', 'CURRENT_DATE', 'kg.kg_ma')} AS tu_vo_hieu,
              ${tuVoHieu('dai', 'CURRENT_DATE', 'kg.kg_ma')} AS nhom_vo_hieu
         FROM phong p
         JOIN tang t ON t.tang_stt = p.tang_stt
         JOIN khu k ON k.khu_ma = t.khu_ma
         JOIN phong_khung_gio kg ON kg.ks_ma = k.ks_ma
         LEFT JOIN LATERAL (
           SELECT p2.phong_ma
             FROM phong p2
            WHERE p2.is_dai_dien IS TRUE
              AND p.nhom_phong_ma IS NOT NULL
              AND p2.nhom_phong_ma = p.nhom_phong_ma
            LIMIT 1
         ) dai ON TRUE
        WHERE p.phong_ma = $1
        ORDER BY kg.kg_checkin NULLS LAST, kg.kg_ma
        LIMIT 100`,
      [phongMa]
    );
    return rows;
  },

  /**
   * Đơn/giữ chỗ **từ hôm nay** của các phòng sắp vô hiệu (`VH-04`, `VH-12`).
   * Mỗi dòng = một suất còn hiệu lực; `kgMa` khác `null` thì chỉ xét đúng khung giờ đó.
   */
  getDonTuHomNay: async (client, phongMaList = [], kgMa = null) => {
    const danhSach = Array.from(new Set(phongMaList.filter(Boolean)));
    if (!danhSach.length) return [];

    const { rows } = await client.query(
      `SELECT DISTINCT TO_CHAR(d.pdd_ngay, 'YYYY-MM-DD') AS ngay,
              d.kg_ma, kg.kg_ten, d.hdks_ma
         FROM phong_da_dat d
         JOIN phong_khung_gio kg ON kg.kg_ma = d.kg_ma
        WHERE d.phong_ma = ANY($1)
          AND d.pdd_ngay >= CURRENT_DATE
          AND ($2::varchar IS NULL OR d.kg_ma = $2::varchar)
        ORDER BY ngay, kg.kg_ten, d.hdks_ma
        LIMIT 20`,
      [danhSach, kgMa]
    );
    return rows;
  },

  /**
   * Xoá dòng `TTP04` của các phòng — dùng cho cả "vô hiệu lại" và "mở lại".
   * `kgMa` khác `null` thì chỉ xoá đúng khung giờ đó (`VH-09`).
   */
  xoaTTP04: async (client, phongMaList = [], kgMa = null) => {
    const danhSach = Array.from(new Set(phongMaList.filter(Boolean)));
    if (!danhSach.length) return 0;

    const { rowCount } = await client.query(
      `DELETE FROM chi_tiet_tt_phong
        WHERE ttp_ma = $1
          AND phong_ma = ANY($2)
          AND ($3::varchar IS NULL OR kg_ma = $3::varchar)`,
      [TTP_VO_HIEU, danhSach, kgMa]
    );
    return rowCount;
  },

  /**
   * Ghi một dòng `TTP04` cho mỗi (phòng, khung giờ), hiệu lực từ hôm nay tới
   * `9999-12-31`. Gọi sau `xoaTTP04` trong cùng transaction nên PK không bị trùng.
   */
  insertTTP04: async (client, phongMaList = [], kgMaList = [], tuNgay) => {
    const phong = Array.from(new Set(phongMaList.filter(Boolean)));
    const khungGio = Array.from(new Set(kgMaList.filter(Boolean)));
    if (!phong.length || !khungGio.length) return 0;

    const params = [tuNgay, NGAY_VO_HIEU_KET_THUC, TTP_VO_HIEU];
    const values = [];
    for (const phongMa of phong) {
      for (const kgMa of khungGio) {
        params.push(phongMa, kgMa);
        values.push(
          `($1::date, $2::date, $${params.length - 1}, $3, $${params.length})`
        );
      }
    }

    const { rowCount } = await client.query(
      `INSERT INTO chi_tiet_tt_phong
         (ttp_thoidiembd, ttp_thoidiemkt, phong_ma, ttp_ma, kg_ma)
       VALUES ${values.join(', ')}`,
      params
    );
    return rowCount;
  },
};

module.exports = PhongVohieuModel;
