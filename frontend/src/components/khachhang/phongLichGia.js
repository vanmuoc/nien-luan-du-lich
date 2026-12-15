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

/* ===================== Ngày / thứ / tuần (bảng giá công khai) ===================== */

/** Thứ đầy đủ, index theo `Date.getDay()` (0 = Chủ nhật). */
export const THU_DAY_DU = [
  "Chủ nhật",
  "Thứ hai",
  "Thứ ba",
  "Thứ tư",
  "Thứ năm",
  "Thứ sáu",
  "Thứ bảy",
];

const pad = (n) => String(n).padStart(2, "0");

/** `YYYY-MM-DD` → `{ year, month, day }` theo lịch địa phương; sai định dạng ⇒ `null`. */
const tachNgay = (ngay) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ngay ?? ""));
  if (!m) return null;
  return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
};

const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** `YYYY-MM-DD` → `DD/MM`; sai định dạng ⇒ chuỗi rỗng. */
export const dm = (ngay) => {
  const p = tachNgay(ngay);
  return p ? `${pad(p.day)}/${pad(p.month)}` : "";
};

/** Thứ của ngày, tính theo lịch địa phương để không lệch 1 ngày do UTC. */
export const thuCuaNgay = (ngay) => {
  const p = tachNgay(ngay);
  if (!p) return "";
  return THU_DAY_DU[new Date(p.year, p.month - 1, p.day).getDay()];
};

/**
 * Tuần chứa ngày đó, tính **thứ hai → chủ nhật** (tuần làm việc Việt Nam).
 * Dùng để chèn dòng phân cách khi hết tuần trong bảng giá.
 *
 * @param {string} ngay `YYYY-MM-DD`
 * @returns {{batDau: string, ketThuc: string}} cũng dạng `YYYY-MM-DD`
 */
export const tuanCuaNgay = (ngay) => {
  const p = tachNgay(ngay);
  if (!p) return { batDau: "", ketThuc: "" };
  const thu = new Date(p.year, p.month - 1, p.day).getDay();
  const lech = (thu + 6) % 7; // thứ hai = 0 … chủ nhật = 6
  return {
    batDau: ymd(new Date(p.year, p.month - 1, p.day - lech)),
    ketThuc: ymd(new Date(p.year, p.month - 1, p.day - lech + 6)),
  };
};

/** Hôm nay theo lịch địa phương, dạng `YYYY-MM-DD` (không dùng `toISOString`). */
export const homNay = () => ymd(new Date());
