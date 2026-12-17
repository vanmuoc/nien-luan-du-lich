// src/shared/utils/bulkGia.js
const { formatDateOnly } = require('./dateOnly');
const { findCoverNext, planMacDinhSave } = require('./giaMacDinh');

/**
 * Lập kế hoạch cập nhật bảng giá mặc định cho nhiều phòng (UC-KS-PHONG-02).
 *
 * Mỗi (phòng, khung giờ) dùng **cùng luật** với lưu một phòng (`planMacDinhSave`):
 * dòng phủ ngày áp dụng ⇒ ghi đè/tách; chưa có dòng phủ mà có dòng hẹn bắt đầu sau
 * ngày áp dụng ⇒ **chèn giá bán trước**, giữ nguyên dòng hẹn.
 *
 * - Giá đã đúng mức mới ⇒ bỏ qua, **trừ** ca `insert_before`: chưa có giá bán tại ngày
 *   thì dù số tiền trùng giá hẹn vẫn phải chèn, nếu không phòng vẫn không có giá hiệu
 *   lực hôm nay để gửi duyệt.
 * - Giá đọc/ghi theo phòng đại diện của nhóm; phòng vật lý ghi cùng phòng đại diện.
 *
 * @param {{
 *   rooms: Array<{phong_ma:string, phong_ten:string, dai_dien_ma?:string}>,
 *   prices: Array<{phong_ma:string, kg_ma:string, gp_giathue:number|string,
 *     gp_ngaybatdau?:Date|string|null, gp_ngayketthuc?:Date|string|null}>,
 *   dataArray: Array<{kg_ma:string, gp_giathue:number|string}>,
 *   ngayApDung: string,
 *   today?: Date|string,
 * }} input
 */
function buildBulkGiaPlan({
  rooms = [],
  prices = [],
  dataArray = [],
  ngayApDung,
  today = new Date(),
}) {
  const rowsTheoCap = new Map();
  for (const row of prices) {
    const key = `${row.phong_ma}|${row.kg_ma}`;
    if (!rowsTheoCap.has(key)) rowsTheoCap.set(key, []);
    rowsTheoCap.get(key).push(row);
  }

  const ngay = formatDateOnly(ngayApDung);
  const writes = [];
  const updated = [];
  const skipped = [];
  const conflicts = [];

  for (const room of rooms) {
    const daiDienMa = room.dai_dien_ma || room.phong_ma;
    const roomWrites = [];
    const roomConflicts = [];

    for (const item of dataArray) {
      const { cover, next } = findCoverNext(rowsTheoCap.get(`${daiDienMa}|${item.kg_ma}`), ngay);
      const plan = planMacDinhSave({
        cover,
        nextStart: next?.gp_ngaybatdau,
        ngayApDung: ngay,
        today,
      });

      if (plan.action === 'conflict') {
        roomConflicts.push({
          phong_ma: room.phong_ma,
          phong_ten: room.phong_ten,
          kg_ma: item.kg_ma,
          ngay_ap_dung: ngay,
        });
        continue;
      }

      const giaMoi = Number(item.gp_giathue);
      if (plan.action !== 'insert_before' && cover && Number(cover.gp_giathue) === giaMoi) {
        continue;
      }

      roomWrites.push({
        phong_ma: room.phong_ma,
        phong_ten: room.phong_ten,
        dai_dien_ma: daiDienMa,
        kg_ma: item.kg_ma,
        gp_giathue: giaMoi,
        hanh_dong: plan.action,
        ngay_ket_thuc: plan.ngay_ket_thuc,
        tu_gia: cover ? Number(cover.gp_giathue) : null,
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
