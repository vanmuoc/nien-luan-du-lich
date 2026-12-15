// src/components/khachhang/datPhong.js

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
 * @param {{lichGia?: Array, khungGio?: Array, daChon?: Set<string>}} input
 * @returns {{soO: number, tong: number}} `soO` = số ô thật sự còn hiệu lực
 */
export const tongTienPhong = ({ lichGia = [], khungGio = [], daChon } = {}) => {
  const ketQua = { soO: 0, tong: 0 };
  if (!daChon || typeof daChon.has !== 'function') return ketQua;

  for (const ngay of lichGia) {
    for (const kg of khungGio) {
      if (!daChon.has(khoaO(ngay.ngay, kg.kg_ma))) continue;
      ketQua.soO += 1;
      const muc = (ngay.mucGia || []).find((item) => item.kg_ma === kg.kg_ma);
      const gia = giaHopLe(muc?.gia);
      if (gia !== null) ketQua.tong += gia;
    }
  }
  return ketQua;
};

/**
 * Tổng tiền dịch vụ đã chọn = Σ (số lượng × đơn giá).
 * Dịch vụ không còn trong danh sách hoặc chưa có giá thì bỏ qua (không cộng, không lỗi).
 *
 * @param {Array} dichVu danh sách dịch vụ của khu (từ API chi tiết phòng)
 * @param {Record<string, number>} soLuongTheoMa `{ dvks_ma: 1..99 }`
 * @returns {{soDichVu: number, tong: number}}
 */
export const tongTienDichVu = (dichVu = [], soLuongTheoMa = {}) => {
  const ketQua = { soDichVu: 0, tong: 0 };

  for (const item of dichVu) {
    const soLuong = chuanHoaSoLuong(soLuongTheoMa?.[item.dvks_ma]);
    if (!soLuong) continue;
    const gia = giaHopLe(item.gia);
    if (gia === null) continue;
    ketQua.soDichVu += 1;
    ketQua.tong += soLuong * gia;
  }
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
  if (a && b) return `${a} – ${b}`;
  return a || b;
};
