// src/shared/utils/bulkGia.js
const { formatDateOnly, nextDateOnly } = require('./dateOnly');

/**
 * Lập kế hoạch cập nhật bảng giá mặc định cho nhiều phòng (UC-KS-PHONG-02).
 *
 * - Phòng đã đúng mức giá mới ⇒ bỏ qua, không tạo dòng lịch sử mới.
 * - Phòng đang có giá bắt đầu từ ngày áp dụng trở đi ⇒ xung đột (chặn cả lô).
 * - Giá đọc theo phòng đại diện của nhóm; phòng vật lý ghi cùng phòng đại diện.
 *
 * @param {{
 *   rooms: Array<{phong_ma:string, phong_ten:string, dai_dien_ma?:string}>,
 *   prices: Array<{phong_ma:string, kg_ma:string, gp_giathue:number|string, gp_ngaybatdau?:Date|string|null}>,
 *   dataArray: Array<{kg_ma:string, gp_giathue:number|string}>,
 *   ngayApDung: string,
 * }} input
 */
function buildBulkGiaPlan({ rooms = [], prices = [], dataArray = [], ngayApDung }) {
  const currentByKey = new Map(
    prices.map((row) => [`${row.phong_ma}|${row.kg_ma}`, row])
  );

  const writes = [];
  const updated = [];
  const skipped = [];
  const conflicts = [];

  for (const room of rooms) {
    const daiDienMa = room.dai_dien_ma || room.phong_ma;
    const roomWrites = [];
    const roomConflicts = [];

    for (const item of dataArray) {
      const current = currentByKey.get(`${daiDienMa}|${item.kg_ma}`);
      const giaMoi = Number(item.gp_giathue);

      if (current && Number(current.gp_giathue) === giaMoi) continue;

      if (current?.gp_ngaybatdau) {
        const ngayBatDau = formatDateOnly(current.gp_ngaybatdau);
        if (ngayBatDau >= ngayApDung) {
          roomConflicts.push({
            phong_ma: room.phong_ma,
            phong_ten: room.phong_ten,
            kg_ma: item.kg_ma,
            ngay_bat_dau: ngayBatDau,
            ngay_som_nhat: nextDateOnly(ngayBatDau),
          });
          continue;
        }
      }

      roomWrites.push({
        phong_ma: room.phong_ma,
        phong_ten: room.phong_ten,
        dai_dien_ma: daiDienMa,
        kg_ma: item.kg_ma,
        gp_giathue: giaMoi,
        tu_gia: current ? Number(current.gp_giathue) : null,
      });
    }

    if (roomConflicts.length) {
      conflicts.push(...roomConflicts);
    } else if (roomWrites.length) {
      updated.push({ phong_ma: room.phong_ma, phong_ten: room.phong_ten });
      writes.push(...roomWrites);
    } else {
      skipped.push({ phong_ma: room.phong_ma, phong_ten: room.phong_ten });
    }
  }

  return { writes, updated, skipped, conflicts };
}

module.exports = { buildBulkGiaPlan };
