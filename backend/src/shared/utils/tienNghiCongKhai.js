// src/shared/utils/tienNghiCongKhai.js
/**
 * Gộp các dòng `tiennghi_phong` thành danh sách tiện nghi của một phòng cho trang khách
 * (UC-KH-PHONG-01 §5).
 *
 * Bảng `tiennghi_phong` có PK `(tn_ma, phong_ma, pha_ma)`: **mỗi ảnh của một tiện nghi là một
 * dòng**. Vì vậy model trả rows thô (đã sắp ảnh chính trước), còn service gọi hàm này để:
 * - mỗi `tn_ma` chỉ còn **một** mục tiện nghi (không lặp thẻ, không trùng `key` React);
 * - `anh_list` = toàn bộ ảnh của tiện nghi, giữ thứ tự model trả về (ảnh chính đứng đầu);
 * - `anh` = ảnh chính (phần tử đầu `anh_list`) để nơi khác dùng nhanh, không có ảnh ⇒ `null`;
 * - bỏ ảnh trùng đường dẫn (một tệp có thể được gắn vào nhiều `pha_ma`).
 */

/** @param {Array<object>} rows rows từ `tiennghi_phong` join `tien_nghi`, đã sắp thứ tự */
function groupTienNghi(rows = []) {
  const theoMa = new Map();

  for (const row of rows) {
    const tnMa = row?.tn_ma;
    if (!tnMa) continue;

    let item = theoMa.get(tnMa);
    if (!item) {
      item = {
        tn_ma: tnMa,
        tn_ten: row.tn_ten ?? null,
        tn_mota: row.tn_mota || null,
        anh: null,
        anh_list: [],
      };
      theoMa.set(tnMa, item);
    }

    const link = typeof row.pha_link === 'string' ? row.pha_link.trim() : '';
    if (!link || item.anh_list.some((anh) => anh.link === link)) continue;

    const sothutu = Number(row.pha_sothutu);
    item.anh_list.push({
      pha_ma: row.pha_ma ?? null,
      link,
      mota: row.pha_mota || null,
      anhchinh: Boolean(row.pha_anhchinh),
      sothutu: Number.isFinite(sothutu) ? sothutu : null,
    });
  }

  return [...theoMa.values()].map((item) => ({
    ...item,
    anh: item.anh_list[0]?.link || null,
  }));
}

module.exports = { groupTienNghi };
