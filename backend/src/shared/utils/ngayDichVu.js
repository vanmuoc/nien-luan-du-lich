// src/shared/utils/ngayDichVu.js
/**
 * Ngày được phép mua **dịch vụ** theo các khung giờ phòng khách đã chọn
 * (UC-KH-DATPHONG-03, luật L5/L6 — chốt 17/12/2026).
 *
 * - Chỉ cần khách chọn **một khung giờ bất kỳ của ngày đó** là được mua dịch vụ của ngày đó.
 * - Khung **qua đêm** (giờ trả `<=` giờ nhận, kể cả bằng nhau = 24 giờ) mở thêm **ngày trả
 *   phòng `D+1`**: khách vẫn còn ở tới sáng hôm sau nên dịch vụ sáng hôm sau là hợp lý.
 * - Không có khung giờ phòng nào ⇒ không ngày nào hợp lệ (dịch vụ không đứng riêng).
 *
 * Hàm thuần, không truy vấn CSDL ⇒ test được bằng `node:test`. Service dùng để chặn `422`
 * trước khi trừ tồn; FE có bản tương đương trong `khachhang/datPhong.js`.
 */

const { nextDateOnly } = require('./dateOnly');

/**
 * `"18:00"` / `"18:00:00"` → 1080 phút; sai ⇒ `null`.
 *
 * @param {unknown} gio
 * @returns {number|null}
 */
function phutTrongNgay(gio) {
  const chuoi = String(gio ?? '').trim();
  const khop = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(chuoi);
  if (!khop) return null;
  const gioSo = Number(khop[1]);
  const phutSo = Number(khop[2]);
  if (gioSo > 23 || phutSo > 59) return null;
  return gioSo * 60 + phutSo;
}

/**
 * Khung giờ có kéo sang ngày hôm sau không.
 *
 * Cùng quy ước với `khungGioChongNhau.js`: giờ trả `<=` giờ nhận là qua đêm (bằng nhau =
 * thuê trọn 24 giờ). Thiếu/ sai giờ ⇒ không kết luận qua đêm.
 *
 * @param {{kg_checkin?:string, kg_checkout?:string}|null|undefined} kg
 * @returns {boolean}
 */
function laKhungQuaDem(kg) {
  const vao = phutTrongNgay(kg?.kg_checkin);
  const ra = phutTrongNgay(kg?.kg_checkout);
  if (vao === null || ra === null) return false;
  return ra <= vao;
}

/** Đọc khung giờ từ `Map` (service) hoặc object thường (test). */
function layKhung(khungGioTheoMa, kgMa) {
  if (!khungGioTheoMa || !kgMa) return null;
  return typeof khungGioTheoMa.get === 'function'
    ? khungGioTheoMa.get(kgMa) || null
    : khungGioTheoMa[kgMa] || null;
}

/**
 * Tập ngày `YYYY-MM-DD` mà dịch vụ được phép chọn.
 *
 * @param {{phong?: Array<{ngay:string, kg_ma:string}>,
 *   khungGioTheoMa?: Map<string,object>|Object<string,object>}} input
 * @returns {Set<string>}
 */
function tapNgayDichVuHopLe({ phong = [], khungGioTheoMa } = {}) {
  const tap = new Set();

  for (const item of phong) {
    const ngay = String(item?.ngay || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ngay)) continue;

    tap.add(ngay);
    if (laKhungQuaDem(layKhung(khungGioTheoMa, item.kg_ma))) {
      tap.add(nextDateOnly(ngay));
    }
  }

  return tap;
}

/**
 * Các dòng dịch vụ có ngày **không** nằm trong tập ngày hợp lệ.
 *
 * @param {{phong?: Array, dichVu?: Array, khungGioTheoMa?: Map<string,object>|Object<string,object>}} input
 * @returns {Array<{index:number, ngay:string}>} rỗng = hợp lệ hết
 */
function ngayDichVuKhongHopLe({ phong = [], dichVu = [], khungGioTheoMa } = {}) {
  const hopLe = tapNgayDichVuHopLe({ phong, khungGioTheoMa });

  return dichVu
    .map((item, index) => ({ index, ngay: String(item?.ngay || '').trim() }))
    .filter((item) => !hopLe.has(item.ngay));
}

module.exports = {
  phutTrongNgay,
  laKhungQuaDem,
  tapNgayDichVuHopLe,
  ngayDichVuKhongHopLe,
};
