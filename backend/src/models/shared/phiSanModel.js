// src/models/shared/phiSanModel.js
const db = require('../../config/db');
const { STMDTL_MAC_DINH } = require('../../shared/constants/giaPhong');

/**
 * % phí sàn theo **ngành dịch vụ** (`phichieckhausan` là bảng lịch sử: mỗi ngành có nhiều
 * mốc thời điểm, chỉ mốc mới nhất có hiệu lực).
 *
 * Dùng chung cho giá phòng và giá dịch vụ mà khách nhìn thấy (UC-KH-GIA-01). Khách sạn và
 * sàn đọc % của **một** ngành qua `GiaPhongModel.getChiecKhauPhanTram`; hàm này đọc nhiều
 * ngành trong **một** truy vấn để trang danh sách phòng không N+1 (PERF-07).
 */
const PhiSanModel = {
  /**
   * @param {string[]} ndvMaList
   * @returns {Promise<Map<string, number>>} `ndv_ma` → % phí; ngành chưa cấu hình thì **không
   *   có** trong Map (nơi gọi tự coi là 0)
   */
  getTheoNganh: async (ndvMaList = []) => {
    const dsNganh = [...new Set((ndvMaList || []).filter(Boolean))];
    const ketQua = new Map();
    if (!dsNganh.length) return ketQua;

    const { rows } = await db.query(
      `SELECT DISTINCT ON (ndv_ma) ndv_ma, pcks_phantram
         FROM phichieckhausan
        WHERE ndv_ma = ANY($1) AND stmdtl_ma = $2
        ORDER BY ndv_ma, pcks_thoidiem DESC`,
      [dsNganh, STMDTL_MAC_DINH]
    );

    for (const row of rows) {
      ketQua.set(row.ndv_ma, Number(row.pcks_phantram) || 0);
    }
    return ketQua;
  },
};

module.exports = PhiSanModel;
