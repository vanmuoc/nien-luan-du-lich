// src/shared/utils/giaMacDinh.js
const { formatDateOnly, previousDateOnly } = require('./dateOnly');

/**
 * Dòng giá `MẶC ĐỊNH` **phủ** ngày áp dụng và dòng **kế tiếp** của một khung giờ.
 *
 * - `cover`: dòng bắt đầu muộn nhất mà `bắt đầu <= ngày <= kết thúc`. Dòng chưa có
 *   `gp_ngayketthuc` coi như kéo dài vô hạn; `gp_ngaybatdau` rỗng cũng coi là phủ
 *   (dữ liệu cũ) để không sinh hai dòng cùng phủ một ngày.
 * - `next`: dòng bắt đầu sớm nhất **sau** ngày áp dụng — nguồn của ca "chèn giá bán
 *   trước" (phòng chỉ có giá hẹn tương lai).
 *
 * Một lượt duyệt, không phụ thuộc thứ tự trả về của SQL.
 *
 * @param {Array<{gp_giathue?:number|string, gp_ngaybatdau?:Date|string|null,
 *   gp_ngayketthuc?:Date|string|null}>} [rows]
 * @param {Date|string} ngayApDung
 * @returns {{ cover: object|null, next: object|null }}
 */
function findCoverNext(rows = [], ngayApDung) {
  const apDung = formatDateOnly(ngayApDung);
  let cover = null;
  let coverStart = '';
  let next = null;
  let nextStart = '';

  for (const row of rows) {
    const batDau = row?.gp_ngaybatdau ? formatDateOnly(row.gp_ngaybatdau) : '';
    const ketThuc = row?.gp_ngayketthuc ? formatDateOnly(row.gp_ngayketthuc) : '';
    if (ketThuc && ketThuc < apDung) continue;

    if (!batDau || batDau <= apDung) {
      if (!cover || batDau >= coverStart) {
        cover = row;
        coverStart = batDau;
      }
      continue;
    }

    if (!next || batDau < nextStart) {
      next = row;
      nextStart = batDau;
    }
  }

  return { cover, next };
}

/** Đọc ngày từ dòng SQL (`gp_ngaybatdau`) hoặc dòng đã chuẩn hoá (`bat_dau`). */
function ngayCua(row, cotSql, cotChuan) {
  if (!row) return '';
  const value = row[cotSql] !== undefined ? row[cotSql] : row[cotChuan];
  return value ? formatDateOnly(value) : '';
}

/**
 * Quyết định cách lưu giá mặc định của **một khung giờ** (UC-KS-PHONG-01 §3).
 *
 * Luật xoay quanh **ngày áp dụng** chứ không quanh "dòng đang mở" — nhờ vậy phòng chỉ
 * có giá hẹn tương lai vẫn tạo được giá bán từ hôm nay:
 *
 * - `insert`: chưa có dòng phủ ngày áp dụng và cũng không có dòng hẹn sau đó.
 * - `insert_before`: chưa có dòng phủ, nhưng có dòng hẹn **bắt đầu sau** ngày áp dụng
 *   ⇒ chèn `[ngày áp dụng .. ngày liền trước ngày hẹn]`, giữ nguyên dòng hẹn cả ngày
 *   lẫn giá.
 * - `overwrite`: dòng phủ **bắt đầu đúng** ngày áp dụng ⇒ chỉ đổi số tiền, không sinh
 *   dòng lịch sử (nhờ vậy lưu lại trong cùng ngày là idempotent).
 * - `replace`: dòng phủ bắt đầu **trước** ngày áp dụng ⇒ đóng dòng đó bằng ngày liền
 *   trước rồi chèn dòng mới, giữ nguyên ngày kết thúc cũ (nếu có).
 * - `conflict`: ngày áp dụng **trước hôm nay** — luật chặn duy nhất, để không sửa
 *   lịch sử giá đã bán.
 *
 * `ngay_ket_thuc` là ngày kết thúc của **dòng sẽ chèn** (`null` = còn mở).
 *
 * @param {{
 *   cover?: { bat_dau?: Date|string|null, ket_thuc?: Date|string|null }|null,
 *   nextStart?: Date|string|null,
 *   ngayApDung: Date|string,
 *   today?: Date|string,
 * }} input
 * @returns {{ action: 'insert'|'insert_before'|'overwrite'|'replace'|'conflict',
 *   ngay_ket_thuc: string|null }}
 */
function planMacDinhSave({ cover = null, nextStart = null, ngayApDung, today = new Date() }) {
  const apDung = formatDateOnly(ngayApDung);
  const homNay = formatDateOnly(today);

  if (apDung < homNay) return { action: 'conflict', ngay_ket_thuc: null };

  if (cover) {
    const batDau = ngayCua(cover, 'gp_ngaybatdau', 'bat_dau');
    const ketThuc = ngayCua(cover, 'gp_ngayketthuc', 'ket_thuc');
    if (batDau === apDung) return { action: 'overwrite', ngay_ket_thuc: ketThuc || null };
    return { action: 'replace', ngay_ket_thuc: ketThuc || null };
  }

  const keTiep = nextStart ? formatDateOnly(nextStart) : '';
  if (keTiep) {
    return { action: 'insert_before', ngay_ket_thuc: previousDateOnly(keTiep) };
  }

  return { action: 'insert', ngay_ket_thuc: null };
}

/**
 * Áp kế hoạch đã chốt bằng các hàm ghi của model — dùng chung cho lưu một phòng
 * (`giaPhongService.saveGiaMacDinh`) và cập nhật hàng loạt (`phongService.bulkUpdateGia`)
 * để hai đường không lệch luật.
 *
 * KHÔNG gọi khi `plan.action === 'conflict'`: service phải ném `422` trước.
 *
 * @param {object} model `GiaPhongModel`
 * @param {object} client client đang trong transaction
 * @param {{
 *   phong_ma: string, kg_ma: string, ngay_ap_dung: Date|string,
 *   gp_giathue: number|string, so_luong: number,
 *   plan: { action: string, ngay_ket_thuc: string|null },
 * }} params
 */
async function applyMacDinhSave(
  model,
  client,
  { phong_ma, kg_ma, ngay_ap_dung, gp_giathue, so_luong, plan }
) {
  const ngay = formatDateOnly(ngay_ap_dung);

  if (plan.action === 'overwrite') {
    await model.updateMacDinhTaiNgay(client, {
      phong_ma,
      kg_ma,
      ngay,
      gp_giathue,
      so_luong,
    });
    return;
  }

  if (plan.action === 'replace') {
    await model.closeMacDinhTruocNgay(client, {
      phong_ma,
      kg_ma,
      ngay,
      ngay_ket_thuc: previousDateOnly(ngay),
    });
  }

  await model.insertMacDinh(client, {
    phong_ma,
    kg_ma,
    gp_giathue,
    ngay_bat_dau: ngay,
    ngay_ket_thuc: plan.ngay_ket_thuc,
    so_luong,
  });
}

module.exports = { applyMacDinhSave, findCoverNext, planMacDinhSave };
