// src/models/shared/phongDaDatModel.js
const db = require('../../config/db');
const { TTP_VO_HIEU } = require('../../shared/utils/phongVohieu');

/**
 * Bảng gán **phòng vật lý** cho từng suất của đơn (`phong_da_dat`) — UC-KS-TRACUU-01,
 * TON-02..TON-09. Dùng chung cho luồng khách đặt/huỷ (ghi, xoá) và màn khách sạn tra
 * cứu (đọc), giống `shared/thanhToanModel.js`. Chỉ SQL + map row (BE-MD-01).
 *
 * Bảng này KHÔNG thay `phong_ton_ngay`: `ptn_daban` vẫn là nguồn "đã bán" (TON-10).
 */
const PhongDaDatModel = {
  /**
   * Ghi nhiều dòng gán trong **một** câu lệnh (một đơn có thể vài chục dòng).
   *
   * Không dùng `ON CONFLICT DO NOTHING`: trùng PK `(phong_ma, kg_ma, pdd_ngay)` nghĩa là
   * hai đơn cùng chiếm một phòng — service bắt `23505` để trả `409` thay vì nuốt lỗi
   * (TON-07).
   *
   * @param {object} client client trong transaction (BE-SV-03)
   * @param {Array<{phong_ma:string, kg_ma:string, pdd_ngay:string, hdks_ma:string,
   *   pdd_donvi:number}>} rows
   * @returns {Promise<number>} số dòng đã ghi
   */
  insertNhieu: async (client, rows = []) => {
    if (!rows.length) return 0;

    const values = [];
    const params = [];
    for (const row of rows) {
      const base = params.length;
      values.push(`($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5})`);
      params.push(row.phong_ma, row.kg_ma, row.pdd_ngay, row.hdks_ma, row.pdd_donvi);
    }

    const { rowCount } = await client.query(
      `INSERT INTO phong_da_dat (phong_ma, kg_ma, pdd_ngay, hdks_ma, pdd_donvi)
       VALUES ${values.join(', ')}`,
      params
    );
    return rowCount;
  },

  /**
   * Nhả **mọi** phòng của đơn (huỷ / quá hạn 15 phút / hoàn tiền) — TON-09.
   * Xoá hẳn thay vì đánh dấu để PK nhả ô cho đơn khác.
   */
  xoaTheoDon: async (client, hdksMa) => {
    const { rowCount } = await client.query(
      `DELETE FROM phong_da_dat WHERE hdks_ma = $1`,
      [hdksMa]
    );
    return rowCount;
  },

  /**
   * Phòng vật lý của **phòng bán được** (đại diện nhóm hoặc phòng độc lập) — TON-01.
   * Phòng độc lập trả chính nó; phòng đại diện trả toàn bộ phòng con của nhóm.
   *
   * Trả **tổng** phòng vật lý (kể cả phòng đang vô hiệu một vài khung giờ): trần bán và bước
   * gán phòng lọc theo từng cặp (khung giờ, ngày) bằng `getVoHieuTheoCap` (`VH-09`).
   *
   * @param {object} client
   * @param {string[]} phongBanMaList mã phòng bán được (`chitiethd_phong.phong_ma`)
   * @returns {Promise<Array<{phong_ma:string, phong_so:string|null,
   *   tang_stt:string|null, phong_ban_ma:string}>>}
   */
  getPhongVatLyTheoPhongBan: async (client, phongBanMaList = []) => {
    const danhSach = Array.from(new Set(phongBanMaList.filter(Boolean)));
    if (!danhSach.length) return [];

    const { rows } = await client.query(
      `SELECT v.phong_ma, v.phong_so, v.tang_stt, b.phong_ma AS phong_ban_ma
         FROM phong b
         JOIN phong v
           ON (b.is_dai_dien IS TRUE
               AND b.nhom_phong_ma IS NOT NULL
               AND v.nhom_phong_ma = b.nhom_phong_ma
               AND v.is_dai_dien IS NOT TRUE)
           OR (b.is_dai_dien IS NOT TRUE AND v.phong_ma = b.phong_ma)
        WHERE b.phong_ma = ANY($1)
        ORDER BY v.tang_stt, v.phong_so NULLS LAST, v.phong_ma
        LIMIT 500`,
      [danhSach]
    );
    return rows;
  },

  /**
   * Các cặp **(phòng vật lý, khung giờ, ngày)** đang bị vô hiệu trong những cặp mà đơn cần —
   * `VH-09..VH-11`. Dùng cho hai chỗ cùng một nguồn: kẹp trần bán theo khung giờ và loại
   * phòng khỏi bước gán phòng của đúng (khung giờ, ngày) đó.
   *
   * Gồm cả **kế thừa** từ phòng đại diện cùng nhóm (vô hiệu đại diện ở khung giờ nào thì mọi
   * phòng con nghỉ khung giờ đó).
   *
   * @param {object} client client trong transaction (BE-SV-03)
   * @param {string[]} phongBanMaList mã phòng bán được
   * @param {Array<{kg_ma:string, ngay:string}>} capList các cặp đơn cần
   * @returns {Promise<Array<{phong_ma:string, kg_ma:string, ngay:string}>>}
   */
  getVoHieuTheoCap: async (client, phongBanMaList = [], capList = []) => {
    const danhSach = Array.from(new Set(phongBanMaList.filter(Boolean)));
    const cap = Array.from(
      new Map(
        capList
          .filter((item) => item?.kg_ma && item?.ngay)
          .map((item) => [`${item.kg_ma}|${item.ngay}`, item])
      ).values()
    );
    if (!danhSach.length || !cap.length) return [];

    const { rows } = await client.query(
      `SELECT DISTINCT v.phong_ma, y.kg_ma, TO_CHAR(y.ngay, 'YYYY-MM-DD') AS ngay
         FROM unnest($2::varchar[], $3::date[]) AS y(kg_ma, ngay)
         JOIN phong b ON b.phong_ma = ANY($1)
         JOIN phong v
           ON (b.is_dai_dien IS TRUE
               AND b.nhom_phong_ma IS NOT NULL
               AND v.nhom_phong_ma = b.nhom_phong_ma
               AND v.is_dai_dien IS NOT TRUE)
           OR (b.is_dai_dien IS NOT TRUE AND v.phong_ma = b.phong_ma)
         JOIN chi_tiet_tt_phong c
           ON c.ttp_ma = '${TTP_VO_HIEU}'
          AND c.kg_ma = y.kg_ma
          AND y.ngay BETWEEN c.ttp_thoidiembd AND c.ttp_thoidiemkt
         JOIN phong pv ON pv.phong_ma = c.phong_ma
        WHERE pv.phong_ma = v.phong_ma
           OR (v.nhom_phong_ma IS NOT NULL
               AND pv.nhom_phong_ma = v.nhom_phong_ma
               AND pv.is_dai_dien IS TRUE)`,
      [danhSach, cap.map((item) => item.kg_ma), cap.map((item) => item.ngay)]
    );
    return rows;
  },

  /**
   * Dòng gán đã có của các phòng trong những ngày của đơn — để kiểm trùng/giao giờ
   * **trước khi** ghi (TON-07, TON-08).
   *
   * @param {object} client
   * @param {{phongMaList:string[], ngayList:string[]}} input
   * @returns {Promise<Array<{phong_ma:string, kg_ma:string, ngay:string}>>}
   */
  getDaGanTheoNgay: async (client, { phongMaList = [], ngayList = [] } = {}) => {
    if (!phongMaList.length || !ngayList.length) return [];

    const { rows } = await client.query(
      `SELECT phong_ma, kg_ma, TO_CHAR(pdd_ngay, 'YYYY-MM-DD') AS ngay
         FROM phong_da_dat
        WHERE phong_ma = ANY($1)
          AND pdd_ngay = ANY($2::date[])
        LIMIT 5000`,
      [phongMaList, ngayList]
    );
    return rows;
  },

  /**
   * Ngày gần nhất phòng từng được dùng **trong quá khứ** (`phong_ma → YYYY-MM-DD`).
   * Phòng chưa có dòng nào không xuất hiện trong kết quả ⇒ coi là lâu nhất (TON-03).
   *
   * @param {object} client
   * @param {string[]} phongMaList
   */
  getLichSuDung: async (client, phongMaList = []) => {
    if (!phongMaList.length) return [];

    const { rows } = await client.query(
      `SELECT phong_ma, TO_CHAR(MAX(pdd_ngay), 'YYYY-MM-DD') AS lan_cuoi
         FROM phong_da_dat
        WHERE phong_ma = ANY($1)
          AND pdd_ngay < CURRENT_DATE
        GROUP BY phong_ma`,
      [phongMaList]
    );
    return rows;
  },
};

module.exports = PhongDaDatModel;
