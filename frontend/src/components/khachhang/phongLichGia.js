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

/* ============ Thời điểm của khung giờ đã chọn (UC-KH-DATPHONG-03 §6.1) ============ */

/**
 * Mốc **bắt đầu** của một khung giờ trong một ngày, theo lịch địa phương.
 *
 * Dùng `new Date(năm, tháng - 1, ngày, giờ, phút)` chứ không parse chuỗi ISO để
 * không lệch múi giờ như `new Date("2026-12-17T14:00:00")` (chuỗi không có `Z`
 * vẫn bị hiểu là giờ máy, nhưng `phutTrongNgay` đã tách sẵn nên làm vậy rõ ràng hơn).
 *
 * @param {string} ngay `YYYY-MM-DD`
 * @param {unknown} gio `"14:00:00"` / `"14:00"`
 * @returns {Date|null} `null` khi ngày hoặc giờ không đọc được
 */
export const mocKhungGio = (ngay, gio) => {
  const phan = tachNgay(ngay);
  const phut = phutTrongNgay(gio);
  if (!phan || phut === null) return null;
  return new Date(phan.year, phan.month - 1, phan.day, Math.floor(phut / 60), phut % 60, 0, 0);
};

/**
 * Khung giờ **sớm nhất** trong các ô khách đã chọn — dùng cho cửa sổ xác nhận
 * trước khi tạo đơn (`DP-01..DP-06`).
 *
 * - Thứ tự: ngày tăng dần, cùng ngày thì theo giờ nhận phòng; giờ hỏng xuống cuối.
 * - `conLaiPhut`: dương = còn bao nhiêu phút nữa mới tới, âm = đã qua bao nhiêu phút,
 *   `null` = không đọc được giờ nhận phòng (không hiện câu đếm ngược).
 * - **Không** đọc đồng hồ hệ thống: `bayGio` do nơi gọi truyền vào để kiểm được bằng `node`.
 *
 * @param {{dsPhong?: Array<{ngay:string, kg_ma:string}>, khungGio?: Array<object>,
 *          bayGio?: Date}} input
 * @returns {{ngay:string, kg_ma:string, kg_ten:string, checkin:unknown, checkout:unknown,
 *   conLaiPhut:number|null, daQuaNgay:boolean, soKhung:number, soKhungKhac:number}|null}
 */
export const khungGioSomNhat = ({ dsPhong = [], khungGio = [], bayGio = new Date() } = {}) => {
  const theoMa = new Map();
  for (const kg of khungGio || []) {
    if (kg && kg.kg_ma) theoMa.set(kg.kg_ma, kg);
  }

  const ds = [];
  for (const dong of dsPhong || []) {
    const kg = theoMa.get(dong?.kg_ma);
    if (!kg || !dong?.ngay) continue;
    const batDau = mocKhungGio(dong.ngay, kg.kg_checkin);
    ds.push({
      ngay: String(dong.ngay),
      kg_ma: String(kg.kg_ma),
      kg_ten: String(kg.kg_ten ?? ''),
      checkin: kg.kg_checkin ?? '',
      checkout: kg.kg_checkout ?? '',
      batDau,
      moc: batDau ? batDau.getTime() : Date.parse(`${dong.ngay}T00:00:00`),
    });
  }
  if (!ds.length) return null;

  ds.sort((a, b) => {
    const x = Number.isFinite(a.moc) ? a.moc : Number.MAX_SAFE_INTEGER;
    const y = Number.isFinite(b.moc) ? b.moc : Number.MAX_SAFE_INTEGER;
    if (x !== y) return x - y;
    return a.kg_ma.localeCompare(b.kg_ma);
  });

  const dau = ds[0];
  return {
    ngay: dau.ngay,
    kg_ma: dau.kg_ma,
    kg_ten: dau.kg_ten,
    checkin: dau.checkin,
    checkout: dau.checkout,
    conLaiPhut: dau.batDau
      ? Math.round((dau.batDau.getTime() - bayGio.getTime()) / 60000)
      : null,
    daQuaNgay: dau.ngay < ymd(bayGio),
    soKhung: ds.length,
    soKhungKhac: ds.length - 1,
  };
};

/**
 * Khoảng thời gian (phút) thành câu tiếng Việt: `"3 ngày 4 giờ"`, `"2 giờ 15 phút"`,
 * `"45 phút"`, `"dưới 1 phút"`. Nhận số âm (đã trễ) vì chỉ dùng độ lớn.
 *
 * @param {number} phut
 * @returns {string}
 */
export const moTaKhoangThoiGian = (phut) => {
  const tong = Math.abs(Math.round(Number(phut) || 0));
  if (tong < 1) return 'dưới 1 phút';
  const ngay = Math.floor(tong / 1440);
  const gio = Math.floor((tong % 1440) / 60);
  const phutLe = tong % 60;
  if (ngay > 0) return gio > 0 ? `${ngay} ngày ${gio} giờ` : `${ngay} ngày`;
  if (gio > 0) return phutLe > 0 ? `${gio} giờ ${phutLe} phút` : `${gio} giờ`;
  return `${phutLe} phút`;
};
