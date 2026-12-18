// src/shared/utils/ngayDichVu.js
/**
 * Ngày được phép mua **dịch vụ** theo các khung giờ phòng khách đã chọn
 * (UC-KH-DATPHONG-03, luật L5 — chốt 17/12/2026, siết lại 18/12/2026).
 *
 * - Chỉ cần khách chọn **một khung giờ bất kỳ của ngày đó** là được mua dịch vụ của ngày đó.
 * - **Không** xét giờ trong ngày và **không** mở thêm ngày kế tiếp cho khung qua đêm: đơn qua
 *   đêm chỉ mua được dịch vụ của ngày nhận phòng (chốt 18/12/2026, bỏ nhánh `D+1` cũ).
 * - Không có khung giờ phòng nào ⇒ không ngày nào hợp lệ (dịch vụ không đứng riêng).
 *
 * Hàm thuần, không truy vấn CSDL ⇒ test được bằng `node:test`. Service dùng để chặn `422`
 * trước khi trừ tồn; FE có bản tương đương trong `khachhang/datPhong.js`.
 */

/**
 * Tập ngày `YYYY-MM-DD` mà dịch vụ được phép chọn: đúng những ngày có ô phòng đã chọn.
 *
 * @param {{phong?: Array<{ngay:string}>}} input
 * @returns {Set<string>}
 */
function tapNgayDichVuHopLe({ phong = [] } = {}) {
  const tap = new Set();

  for (const item of phong) {
    const ngay = String(item?.ngay || '').trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(ngay)) tap.add(ngay);
  }

  return tap;
}

/**
 * Các dòng dịch vụ có ngày **không** nằm trong tập ngày hợp lệ.
 *
 * @param {{phong?: Array, dichVu?: Array}} input
 * @returns {Array<{index:number, ngay:string}>} rỗng = hợp lệ hết
 */
function ngayDichVuKhongHopLe({ phong = [], dichVu = [] } = {}) {
  const hopLe = tapNgayDichVuHopLe({ phong });

  return dichVu
    .map((item, index) => ({ index, ngay: String(item?.ngay || '').trim() }))
    .filter((item) => !hopLe.has(item.ngay));
}

module.exports = {
  tapNgayDichVuHopLe,
  ngayDichVuKhongHopLe,
};
