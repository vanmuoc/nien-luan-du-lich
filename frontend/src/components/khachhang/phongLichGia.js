// src/components/khachhang/phongLichGia.js

/** `"21:00:00"` → 1260 (phút tính từ 0 giờ); chuỗi rỗng/hỏng ⇒ `null`. */
export const phutTrongNgay = (gio) => {
  const chuoi = String(gio ?? "").trim();
  if (!chuoi) return null;
  const [h, m] = chuoi.split(":");
  if (!/^\d{1,2}$/.test(h || "")) return null;
  const phut = Number(m);
  return Number(h) * 60 + (Number.isFinite(phut) ? phut : 0);
};

/**
 * Cột khung giờ **luôn tăng dần theo giờ nhận phòng** (`kg_checkin`), không phụ thuộc
 * thứ tự API trả về — thêm khung giờ mới thì chen đúng chỗ thay vì nằm cuối bảng.
 *
 * - Khung qua đêm (`18:00–06:00`) đứng cuối vì xét theo giờ nhận phòng.
 * - Cùng giờ nhận phòng ⇒ xếp theo `kg_ma` cho ổn định.
 * - Giờ hỏng (`null`) xuống cuối.
 *
 * @param {Array<{kg_ma?:string, kg_checkin?:string}>} khungGio
 * @returns {Array} mảng mới, không sửa mảng gốc
 */
export const sapXepKhungGio = (khungGio = []) =>
  [...khungGio].sort((a, b) => {
    const x = phutTrongNgay(a.kg_checkin);
    const y = phutTrongNgay(b.kg_checkin);
    const sx = x === null ? Number.MAX_SAFE_INTEGER : x;
    const sy = y === null ? Number.MAX_SAFE_INTEGER : y;
    if (sx !== sy) return sx - sy;
    return String(a.kg_ma ?? "").localeCompare(String(b.kg_ma ?? ""));
  });
