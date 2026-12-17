// src/components/khachhang/datPhong.js
import { phutTrongNgay } from './phongLichGia';

/** Số lượng tối đa cho một dịch vụ (chưa có đơn vị tính nên chặn ở mức hợp lý). */
export const SO_LUONG_TOI_DA = 99;

/** Khoá một ô trong bảng giá: ngày + khung giờ. */
export const khoaO = (ngay, kgMa) => `${ngay}|${kgMa}`;

/**
 * Giá một dòng API đổi sang số dương.
 * `null`/rỗng/0/âm/không phải số ⇒ `null` (coi như “chưa có giá”) để không cộng nhầm.
 * @param {unknown} gia
 * @returns {number|null}
 */
export const giaHopLe = (gia) => {
  if (gia === null || gia === undefined || gia === '') return null;
  const so = Number(gia);
  return Number.isFinite(so) && so > 0 ? so : null;
};

/**
 * Số lượng dịch vụ hợp lệ: số nguyên 1..99.
 * `0`, số âm, `NaN` ⇒ `0` (hiểu là bỏ chọn).
 * @param {unknown} soLuong
 * @returns {number} 0..99
 */
export const chuanHoaSoLuong = (soLuong) => {
  const so = Math.trunc(Number(soLuong));
  if (!Number.isFinite(so) || so < 1) return 0;
  return Math.min(so, SO_LUONG_TOI_DA);
};

/**
 * Tổng tiền phòng của các ô đã chọn.
 *
 * Chỉ tính ô **còn nằm trong lịch đang hiển thị** — đổi “Số ngày xem” làm ô ra khỏi
 * khoảng thì tự hết được tính, không phải dọn state.
 *
 * Mỗi ô nhân với **số phòng khách chọn** (`soLuongTheoO`, mặc định 1) — UC-KH-DATPHONG-03
 * (chốt 17/12/2026).
 *
 * @param {{lichGia?: Array, khungGio?: Array, daChon?: Set<string>,
 *   soLuongTheoO?: Record<string, number>}} input
 * @returns {{soO: number, soPhong: number, tong: number}}
 *   `soO` = số ô còn hiệu lực, `soPhong` = tổng số phòng của các ô đó
 */
export const tongTienPhong = ({
  lichGia = [],
  khungGio = [],
  daChon,
  soLuongTheoO = {},
} = {}) => {
  const ketQua = { soO: 0, soPhong: 0, tong: 0 };
  if (!daChon || typeof daChon.has !== 'function') return ketQua;

  for (const ngay of lichGia) {
    for (const kg of khungGio) {
      const khoa = khoaO(ngay.ngay, kg.kg_ma);
      if (!daChon.has(khoa)) continue;

      ketQua.soO += 1;
      const muc = (ngay.mucGia || []).find((item) => item.kg_ma === kg.kg_ma);
      const gia = giaHopLe(muc?.gia);
      const soLuong = chuanHoaSoLuongPhong(
        soLuongTheoO?.[khoa] ?? 1,
        soLuongPhongToiDa(muc)
      ) || 1;

      ketQua.soPhong += soLuong;
      if (gia !== null) ketQua.tong += gia * soLuong;
    }
  }
  return ketQua;
};

/* ============ Dịch vụ theo ngày + tồn (UC-KH-DATPHONG-02) ============ */

/**
 * Khoá một suất dịch vụ theo ngày: `<dvks_ma>|<YYYY-MM-DD>`.
 * @param {string} dvksMa
 * @param {string} ngay
 * @returns {string}
 */
export const khoaDichVu = (dvksMa, ngay) => `${dvksMa}|${ngay}`;

/**
 * Ngày hôm nay theo **giờ địa phương** dạng `YYYY-MM-DD`
 * (không dùng `toISOString()` — sẽ lệch ngày ở UTC+7).
 * @param {Date} [bayGio]
 * @returns {string}
 */
export const ngayHomNay = (bayGio = new Date()) => {
  const thang = String(bayGio.getMonth() + 1).padStart(2, '0');
  const ngay = String(bayGio.getDate()).padStart(2, '0');
  return `${bayGio.getFullYear()}-${thang}-${ngay}`;
};

/** `2026-12-16` → `16/12`; chuỗi lạ giữ nguyên. */
export const nhanNgayNgan = (ngay) => {
  const [, thang, ngayTrongThang] = String(ngay || '').split('-');
  return ngayTrongThang && thang ? `${ngayTrongThang}/${thang}` : String(ngay || '—');
};

/**
 * Hôm nay đã qua **giờ kết thúc phục vụ** chưa (giờ địa phương).
 * Không có giờ kết thúc ⇒ coi như chưa qua (không khoá ngày).
 *
 * @param {unknown} gioKetThuc `"09:00:00"` / `"09:00"`
 * @param {Date} [bayGio]
 * @returns {boolean}
 */
export const daHetGioPhucVu = (gioKetThuc, bayGio = new Date()) => {
  const khop = String(gioKetThuc || '').match(/^(\d{1,2}):(\d{2})/);
  if (!khop) return false;
  const phutKetThuc = Number(khop[1]) * 60 + Number(khop[2]);
  return bayGio.getHours() * 60 + bayGio.getMinutes() >= phutKetThuc;
};

/**
 * Dòng tồn của một ngày trong response `dichVu[].ton_theo_ngay`.
 * @param {object} item dịch vụ từ API
 * @param {string} ngay `YYYY-MM-DD`
 * @returns {{ngay:string, toi_da:number, da_dung:number, con_lai:number|null}|null}
 */
export const tonCuaNgay = (item, ngay) => {
  const ds = Array.isArray(item?.ton_theo_ngay) ? item.ton_theo_ngay : [];
  return ds.find((row) => row?.ngay === ngay) || null;
};

/**
 * Một ngày của dịch vụ có chọn được không + nhãn hiển thị trên chip.
 *
 * Thứ tự ưu tiên (chốt 15/12/2026):
 * 1. Hôm nay đã qua giờ kết thúc phục vụ ⇒ khoá, “Đã hết giờ phục vụ”.
 * 2. `con_lai = null` (trần 0 của dữ liệu cũ) ⇒ “Không giới hạn”.
 * 3. `con_lai = 0` ⇒ khoá, “Hết chỗ”.
 * 4. Còn lại ⇒ “còn N”.
 *
 * @param {object} item
 * @param {string} ngay
 * @param {Date} [bayGio]
 * @returns {{chonDuoc: boolean, conLai: number|null, nhan: string}}
 */
export const tinhTrangNgayDichVu = (item, ngay, bayGio = new Date()) => {
  const hetGio = ngay === ngayHomNay(bayGio) && daHetGioPhucVu(item?.gio_ket_thuc, bayGio);
  const ton = tonCuaNgay(item, ngay);
  const cap = Math.max(0, Math.trunc(Number(item?.soluot_toi_da) || 0));

  // Không giới hạn: không có dòng tồn mà trần cũng 0, hoặc API trả con_lai = null.
  if ((ton && ton.con_lai === null) || (!ton && cap <= 0)) {
    return hetGio
      ? { chonDuoc: false, conLai: null, nhan: 'Đã hết giờ phục vụ' }
      : { chonDuoc: true, conLai: null, nhan: 'Không giới hạn' };
  }

  // Có dòng tồn ⇒ kẹp 0..trần; không có dòng ⇒ còn đủ trần.
  const conLai =
    ton && ton.con_lai !== null
      ? Math.min(Math.max(0, Math.trunc(Number(ton.con_lai) || 0)), cap)
      : cap;

  if (hetGio) return { chonDuoc: false, conLai, nhan: 'Đã hết giờ phục vụ' };
  if (conLai <= 0) return { chonDuoc: false, conLai: 0, nhan: 'Hết chỗ' };
  return { chonDuoc: true, conLai, nhan: `còn ${conLai}` };
};

/** Trần số lượng của một ngày = `min(tồn còn lại, 99)`. */
export const soLuongToiDaNgay = (item, ngay, bayGio = new Date()) => {
  const { conLai } = tinhTrangNgayDichVu(item, ngay, bayGio);
  return Math.min(conLai === null ? SO_LUONG_TOI_DA : conLai, SO_LUONG_TOI_DA);
};

/**
 * Tổng tiền dịch vụ đã chọn = Σ (số lượng × đơn giá), mỗi khoá là **một suất của một ngày**.
 *
 * `soLuongTheoNgay` dạng `{ "<dvks_ma>|<YYYY-MM-DD>": 1..99 }`. Dịch vụ không còn trong
 * danh sách hoặc chưa có giá thì bỏ qua (không cộng, không lỗi) — giống `tongTienPhong`
 * với khoá lạc sau khi đổi “Số ngày xem”.
 *
 * @param {Array} dichVu danh sách dịch vụ của khu (từ API chi tiết phòng)
 * @param {Record<string, number>} soLuongTheoNgay
 * @returns {{soSuat:number, soNgay:number, soDichVu:number, tong:number}}
 */
export const tongTienDichVuTheoNgay = (dichVu = [], soLuongTheoNgay = {}) => {
  const ketQua = { soSuat: 0, soNgay: 0, soDichVu: 0, tong: 0 };
  const ngayDaTinh = new Set();
  const dichVuDaTinh = new Set();

  for (const [khoa, raw] of Object.entries(soLuongTheoNgay || {})) {
    const [ma, ngay] = String(khoa).split('|');
    if (!ma || !ngay) continue;

    const item = dichVu.find((dv) => dv.dvks_ma === ma);
    if (!item) continue;

    const soLuong = chuanHoaSoLuong(raw);
    if (!soLuong) continue;

    const gia = giaHopLe(item.gia);
    if (gia === null) continue;

    ketQua.soSuat += soLuong;
    ketQua.tong += soLuong * gia;
    ngayDaTinh.add(ngay);
    dichVuDaTinh.add(ma);
  }

  ketQua.soNgay = ngayDaTinh.size;
  ketQua.soDichVu = dichVuDaTinh.size;
  return ketQua;
};

/* ===================== Mô tả giờ phục vụ của dịch vụ ===================== */

/**
 * `"06:00:00"` (hoặc `Date`/chuỗi giờ của PostgreSQL) → `"06:00"`.
 * Giá trị rỗng/không hợp lệ ⇒ `""` để nơi gọi tự ẩn dòng.
 * @param {unknown} gio
 * @returns {string}
 */
export const gioNgan = (gio) => {
  if (gio === null || gio === undefined) return '';
  const chuoi = String(gio);
  const khop = chuoi.match(/(\d{1,2}):(\d{2})/);
  if (!khop) return '';
  return `${khop[1].padStart(2, '0')}:${khop[2]}`;
};

/**
 * Khung giờ phục vụ dạng `"06:00 – 09:00"`.
 * Chỉ có một đầu ⇒ hiện đầu đó; không có đầu nào ⇒ `""`.
 * @param {unknown} batDau
 * @param {unknown} ketThuc
 * @returns {string}
 */
export const moTaGioPhucVu = (batDau, ketThuc) => {
  const a = gioNgan(batDau);
  const b = gioNgan(ketThuc);
  if (a && b) return `${a} - ${b}`;
  return a || b;
};

/* ============ Tồn phòng theo ô + payload đặt phòng (UC-KH-DATPHONG-03) ============ */

/**
 * Số phòng còn lại của một ô lịch giá (`lichGia[].mucGia[].con_lai`).
 *
 * `null` = API không trả trường này (bản cũ) hoặc không xác định ⇒ coi như **chưa biết**,
 * không khoá ô. `0` = đã bán hết (BE tính `trần - đã bán`, xem `tonPhong.js`).
 *
 * @param {{con_lai?: unknown}|null|undefined} muc
 * @returns {number|null}
 */
export const conLaiCuaO = (muc) => {
  if (!muc || muc.con_lai === null || muc.con_lai === undefined) return null;
  const so = Number(muc.con_lai);
  return Number.isFinite(so) ? Math.max(0, Math.trunc(so)) : null;
};

/** Ô đã bán hết ⇒ khoá chọn, hiện nhãn "Hết". */
export const daHetPhong = (muc) => conLaiCuaO(muc) === 0;

/**
 * Số phòng **tối đa** của một ô = tồn còn lại BE trả (`con_lai`, đã kẹp theo số phòng vật
 * lý của nhóm). Không rõ tồn (response cũ) ⇒ 1 để không cho chọn vượt khi chưa kiểm được.
 *
 * @param {{con_lai?: unknown}|null|undefined} muc
 * @returns {number} 0..tồn
 */
export const soLuongPhongToiDa = (muc) => {
  const conLai = conLaiCuaO(muc);
  return conLai === null ? 1 : conLai;
};

/**
 * Số phòng hợp lệ của một ô: số nguyên `1..tồn`.
 * `0`/âm/không phải số ⇒ `0` (bỏ chọn); vượt tồn ⇒ kẹp về tồn.
 *
 * @param {unknown} soLuong
 * @param {unknown} toiDa trần của ô (`soLuongPhongToiDa`)
 * @returns {number}
 */
export const chuanHoaSoLuongPhong = (soLuong, toiDa) => {
  const so = Math.trunc(Number(soLuong));
  if (!Number.isFinite(so) || so < 1) return 0;

  const tran = Math.trunc(Number(toiDa));
  if (!Number.isFinite(tran) || tran < 1) return 1;
  return Math.min(so, tran);
};

/* ====== Ngày trả phòng + ngày được mua dịch vụ (UC-KH-DATPHONG-03, L5/L6) ====== */

/**
 * Ngày liền sau `YYYY-MM-DD` theo lịch địa phương (không dùng `toISOString()` — lệch ngày
 * ở UTC+7). Chuỗi hỏng ⇒ `''`.
 *
 * @param {string} ngay
 * @returns {string}
 */
export const ngayKeTiep = (ngay) => {
  const [nam, thang, ngayTrongThang] = String(ngay || '')
    .split('-')
    .map(Number);
  if (!nam || !thang || !ngayTrongThang) return '';

  const sau = new Date(nam, thang - 1, ngayTrongThang + 1);
  const thangSau = String(sau.getMonth() + 1).padStart(2, '0');
  const ngaySau = String(sau.getDate()).padStart(2, '0');
  return `${sau.getFullYear()}-${thangSau}-${ngaySau}`;
};

/**
 * Khung giờ có kéo sang hôm sau không: giờ trả `<=` giờ nhận (bằng nhau = trọn 24 giờ).
 * Cùng quy ước với `khungGioChongNhau.js` / `ngayDichVu.js` bên BE.
 *
 * @param {{kg_checkin?:string, kg_checkout?:string}|null|undefined} kg
 * @returns {boolean}
 */
export const laKhungQuaDem = (kg) => {
  const vao = phutTrongNgay(kg?.kg_checkin);
  const ra = phutTrongNgay(kg?.kg_checkout);
  if (vao === null || ra === null) return false;
  return ra <= vao;
};

/**
 * Ngày trả phòng của một ô: khung qua đêm ⇒ ngày kế tiếp, khung trong ngày ⇒ `''`.
 *
 * @param {string} ngay
 * @param {object|null|undefined} kg
 * @returns {string}
 */
export const ngayTraPhongCuaO = (ngay, kg) => (laKhungQuaDem(kg) ? ngayKeTiep(ngay) : '');

/**
 * Tập ngày mà khách **được mua dịch vụ**: mọi ngày có ô phòng đã chọn, cộng ngày trả phòng
 * (`D+1`) của các ô qua đêm. Khớp `tapNgayDichVuHopLe` bên BE.
 *
 * @param {{daChon?: Set<string>, khungGio?: Array}} input
 * @returns {Set<string>}
 */
export const tapNgayPhongHopLe = ({ daChon, khungGio = [] } = {}) => {
  const tap = new Set();
  if (!daChon || typeof daChon.forEach !== 'function') return tap;

  const kgTheoMa = new Map((khungGio || []).map((kg) => [kg.kg_ma, kg]));
  daChon.forEach((khoa) => {
    const [ngay, kgMa] = String(khoa).split('|');
    if (!ngay) return;

    tap.add(ngay);
    const kg = kgTheoMa.get(kgMa);
    if (!kg) return;

    const ngayTra = ngayTraPhongCuaO(ngay, kg);
    if (ngayTra) tap.add(ngayTra);
  });

  return tap;
};

/**
 * Các **ngày** đang có dòng dịch vụ nhưng chưa có khung giờ phòng (L7′: không tự xoá,
 * chặn khi gửi).
 *
 * @param {Array<{ngay:string}>} dsDichVu
 * @param {Set<string>} ngayHopLe
 * @returns {string[]} danh sách ngày duy nhất, theo thứ tự gặp
 */
export const ngayThieuPhongCuaDichVu = (dsDichVu = [], ngayHopLe) => {
  const tap = ngayHopLe instanceof Set ? ngayHopLe : new Set();
  const thieu = [];

  for (const item of dsDichVu) {
    const ngay = String(item?.ngay || '');
    if (!ngay || tap.has(ngay) || thieu.includes(ngay)) continue;
    thieu.push(ngay);
  }
  return thieu;
};

/**
 * Danh sách dòng phòng đã chọn, dùng làm payload `phong[]` của API đặt phòng.
 *
 * Chỉ lấy ô **còn nằm trong lịch đang hiển thị** (giống `tongTienPhong`): đổi "Số ngày xem"
 * làm ô ra khỏi khoảng thì tự bỏ, không gửi ngày ngoài cửa sổ.
 *
 * @param {{lichGia?: Array, khungGio?: Array, daChon?: Set<string>,
 *   soLuongTheoO?: Record<string, number>}} input
 * @returns {Array<{ngay:string, kg_ma:string, soLuong:number}>}
 */
export const dsPhongDaChon = ({
  lichGia = [],
  khungGio = [],
  daChon,
  soLuongTheoO = {},
} = {}) => {
  const ds = [];
  if (!daChon || typeof daChon.has !== 'function') return ds;

  for (const ngay of lichGia) {
    for (const kg of khungGio) {
      const khoa = khoaO(ngay.ngay, kg.kg_ma);
      if (!daChon.has(khoa)) continue;

      const muc = (ngay.mucGia || []).find((item) => item.kg_ma === kg.kg_ma);
      const soLuong = chuanHoaSoLuongPhong(
        soLuongTheoO?.[khoa] ?? 1,
        soLuongPhongToiDa(muc)
      ) || 1;

      ds.push({ ngay: ngay.ngay, kg_ma: kg.kg_ma, soLuong });
    }
  }
  return ds;
};

/**
 * Danh sách dòng dịch vụ đã chọn, dùng làm payload `dichVu[]`.
 *
 * Bỏ dòng của dịch vụ không còn trong danh sách khu (đổi phòng/khu) và số lượng không hợp lệ,
 * giống cách `tongTienDichVuTheoNgay` tính tiền — payload và tiền luôn khớp nhau.
 *
 * @param {Array} dichVu danh sách dịch vụ của khu (từ API chi tiết phòng)
 * @param {Record<string, number>} soLuongTheoNgay
 * @returns {Array<{dvks_ma:string, ngay:string, soLuong:number}>}
 */
export const dsDichVuDaChon = (dichVu = [], soLuongTheoNgay = {}) => {
  const ds = [];

  for (const [khoa, raw] of Object.entries(soLuongTheoNgay || {})) {
    const [ma, ngay] = String(khoa).split('|');
    if (!ma || !ngay) continue;
    if (!dichVu.some((dv) => dv.dvks_ma === ma)) continue;

    const soLuong = chuanHoaSoLuong(raw);
    if (!soLuong) continue;

    ds.push({ dvks_ma: ma, ngay, soLuong });
  }
  return ds;
};
