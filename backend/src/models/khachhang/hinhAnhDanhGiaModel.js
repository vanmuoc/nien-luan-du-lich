// src/models/khachhang/hinhAnhDanhGiaModel.js
const db = require('../../config/db');

/**
 * Ảnh của nhận xét đánh giá (DG-12): `hinhanhdanhgiaphong`, `hinhanhdanhgiadichvuks`,
 * `hinhanhdanhgiakhachsan`. Chỉ SQL + map row (BE-MD-01); FK tổng hợp trỏ đúng PK
 * của bảng nhận xét nên xoá nhận xét là ảnh xoá theo (`ON DELETE CASCADE`).
 */
const HinhAnhDanhGiaModel = {
  /**
   * Toàn bộ ảnh của các nhận xét thuộc **một hoặc nhiều đơn** — dùng cho màn khách (trạng thái
   * đánh giá của đơn) và màn/công khai khách sạn (một trang danh sách, gom 1 lần).
   */
  getTheoDanhSachDon: async (hdksMaList) => {
    if (!Array.isArray(hdksMaList) || hdksMaList.length === 0) return [];
    const { rows } = await db.query(
      `SELECT 'phong'::text AS loai, a.hdks_ma, a.phong_ma AS ma_doi_tuong,
              a.dgp_thoidiem AS thoidiem, a.hinhdgp_link AS link,
              a.hinhdgp_mota AS mota, a.hinhdgp_sothutu AS sothutu
         FROM hinhanhdanhgiaphong a
        WHERE a.hdks_ma = ANY($1)
        UNION ALL
       SELECT 'dichvu'::text, a.hdks_ma, a.dvks_ma,
              a.dgdv_ks_thoidiem, a.hinhdgdv_link, a.hinhdgdv_mota, a.hinhdgdv_sothutu
         FROM hinhanhdanhgiadichvuks a
        WHERE a.hdks_ma = ANY($1)
        UNION ALL
       SELECT CASE a.dgks_loai WHEN 'VESINH' THEN 'vesinh' ELSE 'phucvu' END,
              a.hdks_ma, a.dgks_loai, NULL::timestamp, a.hinhdgks_link,
              a.hinhdgks_mota, a.hinhdgks_sothutu
         FROM hinhanhdanhgiakhachsan a
        WHERE a.hdks_ma = ANY($1)
        ORDER BY 1, 2, 3, 4, 7`,
      [hdksMaList]
    );
    return rows;
  },

  /** Ảnh của các nhận xét trong **một đơn**. */
  getTheoDon: async (hdksMa) => HinhAnhDanhGiaModel.getTheoDanhSachDon([hdksMa]),

  /** Ảnh của mọi nhận xét phòng trên trang chi tiết phòng (công khai). */
  getTheoPhong: async (phongMa) => {
    const { rows } = await db.query(
      `SELECT a.hdks_ma, a.dgp_thoidiem AS thoidiem, a.hinhdgp_link AS link,
              a.hinhdgp_mota AS mota, a.hinhdgp_sothutu AS sothutu
         FROM hinhanhdanhgiaphong a
        WHERE a.phong_ma = $1
        ORDER BY a.dgp_thoidiem DESC, a.hinhdgp_sothutu ASC, a.hinhdgp_ma ASC
        LIMIT 500`,
      [phongMa]
    );
    return rows;
  },

  /** Ảnh hiện có của **một** nhận xét phòng (khoá dòng nhận xét trước khi đếm). */
  listTheoPhong: async (client, { hdksMa, phongMa, dgpThoidiem }) => {
    const { rows } = await client.query(
      `SELECT hinhdgp_ma, hinhdgp_link AS link, hinhdgp_mota AS mota, hinhdgp_sothutu AS sothutu
         FROM hinhanhdanhgiaphong
        WHERE hdks_ma = $1 AND phong_ma = $2 AND dgp_thoidiem = $3
        ORDER BY hinhdgp_sothutu ASC, hinhdgp_ma ASC
        LIMIT 20`,
      [hdksMa, phongMa, dgpThoidiem]
    );
    return rows;
  },

  /** Ảnh hiện có của **một** nhận xét dịch vụ. */
  listTheoDichVu: async (client, { hdksMa, dvksMa, dgdvThoidiem }) => {
    const { rows } = await client.query(
      `SELECT hinhdgdv_ma, hinhdgdv_link AS link, hinhdgdv_mota AS mota,
              hinhdgdv_sothutu AS sothutu
         FROM hinhanhdanhgiadichvuks
        WHERE hdks_ma = $1 AND dvks_ma = $2 AND dgdv_ks_thoidiem = $3
        ORDER BY hinhdgdv_sothutu ASC, hinhdgdv_ma ASC
        LIMIT 20`,
      [hdksMa, dvksMa, dgdvThoidiem]
    );
    return rows;
  },

  /** Ảnh hiện có của **một** tiêu chí (vệ sinh/phục vụ). */
  listTheoTieuChi: async (client, { hdksMa, loai }) => {
    const { rows } = await client.query(
      `SELECT hinhdgks_ma, hinhdgks_link AS link, hinhdgks_mota AS mota,
              hinhdgks_sothutu AS sothutu
         FROM hinhanhdanhgiakhachsan
        WHERE hdks_ma = $1 AND dgks_loai = $2
        ORDER BY hinhdgks_sothutu ASC, hinhdgks_ma ASC
        LIMIT 20`,
      [hdksMa, loai]
    );
    return rows;
  },

  insertPhong: async (client, data) => {
    const { rows } = await client.query(
      `INSERT INTO hinhanhdanhgiaphong
         (hinhdgp_ma, hdks_ma, phong_ma, dgp_thoidiem, hinhdgp_link,
          hinhdgp_mota, hinhdgp_sothutu)
       VALUES ($1, $2, $3, $4::timestamp, $5, $6, $7)
       RETURNING hinhdgp_ma, hinhdgp_link AS link, hinhdgp_mota AS mota,
                 hinhdgp_sothutu AS sothutu`,
      [
        data.ma,
        data.hdksMa,
        data.phongMa,
        data.thoiDiem,
        data.link,
        data.mota ?? null,
        data.soThuTu ?? 0,
      ]
    );
    return rows[0];
  },

  insertDichVu: async (client, data) => {
    const { rows } = await client.query(
      `INSERT INTO hinhanhdanhgiadichvuks
         (hinhdgdv_ma, hdks_ma, dvks_ma, dgdv_ks_thoidiem, hinhdgdv_link,
          hinhdgdv_mota, hinhdgdv_sothutu)
       VALUES ($1, $2, $3, $4::timestamp, $5, $6, $7)
       RETURNING hinhdgdv_ma, hinhdgdv_link AS link, hinhdgdv_mota AS mota,
                 hinhdgdv_sothutu AS sothutu`,
      [
        data.ma,
        data.hdksMa,
        data.dvksMa,
        data.thoiDiem,
        data.link,
        data.mota ?? null,
        data.soThuTu ?? 0,
      ]
    );
    return rows[0];
  },

  insertTieuChi: async (client, data) => {
    const { rows } = await client.query(
      `INSERT INTO hinhanhdanhgiakhachsan
         (hinhdgks_ma, hdks_ma, dgks_loai, hinhdgks_link,
          hinhdgks_mota, hinhdgks_sothutu)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING hinhdgks_ma, hinhdgks_link AS link, hinhdgks_mota AS mota,
                 hinhdgks_sothutu AS sothutu`,
      [data.ma, data.hdksMa, data.loai, data.link, data.mota ?? null, data.soThuTu ?? 0]
    );
    return rows[0];
  },
};

module.exports = HinhAnhDanhGiaModel;
