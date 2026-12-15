// src/shared/utils/khungGioChongNhau.js
/**
 * Phát hiện hai khung giờ thuê **chồng lên nhau** (UC-KS-KHUNGGIO-01).
 *
 * Khung giờ là khoảng nửa mở `[checkin, checkout)` trong một ngày:
 * - `08:00–12:00` và `12:00–14:00` **không** chồng nhau (chạm mép là hợp lệ).
 * - `18:00–06:00` là khung **qua đêm** ⇒ tách thành 2 đoạn `[18:00, 24:00)` và
 *   `[00:00, 06:00)` trước khi so.
 * - `checkin === checkout` (VD `08:00–08:00`) hiểu là **cả ngày 24 giờ** nên chồng
 *   với mọi khung khác.
 * - Giờ sai định dạng ⇒ không kết luận chồng (validator đã chặn từ trước).
 */

const PHUT_MOT_NGAY = 24 * 60;

/**
 * `"08:30"` / `"08:30:00"` → 510 phút; sai ⇒ `null`.
 * @param {string} gio
 * @returns {number|null}
 */
function phutTrongNgay(gio) {
  const chuoi = String(gio ?? '').trim();
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(chuoi);
  if (!match) return null;
  const gioSo = Number(match[1]);
  const phutSo = Number(match[2]);
  if (gioSo > 23 || phutSo > 59) return null;
  return gioSo * 60 + phutSo;
}

/**
 * Các đoạn `[từ, đến)` (phút) mà khung giờ chiếm trong ngày.
 * @param {string} checkin
 * @param {string} checkout
 * @returns {Array<[number, number]>|null} `null` khi giờ sai
 */
function doanTrongNgay(checkin, checkout) {
  const vao = phutTrongNgay(checkin);
  const ra = phutTrongNgay(checkout);
  if (vao === null || ra === null) return null;
  if (vao === ra) return [[0, PHUT_MOT_NGAY]];
  if (ra > vao) return [[vao, ra]];
  return [
    [vao, PHUT_MOT_NGAY],
    [0, ra],
  ];
}

/** Hai đoạn nửa mở có phần chung không. */
const giaoNhau = (a, b) => a[0] < b[1] && b[0] < a[1];

/**
 * Hai khung giờ có chồng nhau không.
 * @param {{kg_checkin?:string, kg_checkout?:string}} mot
 * @param {{kg_checkin?:string, kg_checkout?:string}} hai
 * @returns {boolean}
 */
function chongNhau(mot, hai) {
  const a = doanTrongNgay(mot?.kg_checkin, mot?.kg_checkout);
  const b = doanTrongNgay(hai?.kg_checkin, hai?.kg_checkout);
  if (!a || !b) return false;
  return a.some((x) => b.some((y) => giaoNhau(x, y)));
}

/**
 * Tìm khung giờ **đầu tiên** trong danh sách chồng lên khung giờ mới.
 * @param {{kg_checkin?:string, kg_checkout?:string}} moi khung giờ đang lưu
 * @param {Array<object>} danhSach khung giờ đang có của khách sạn
 * @param {string|null} boQuaKgMa mã bỏ qua (chính nó khi sửa)
 * @returns {object|null} khung giờ bị chồng, hoặc `null`
 */
function timKhungGioChongNhau(moi, danhSach = [], boQuaKgMa = null) {
  for (const khung of danhSach) {
    if (boQuaKgMa && khung.kg_ma === boQuaKgMa) continue;
    if (chongNhau(moi, khung)) return khung;
  }
  return null;
}

/**
 * `"08:30:00"` → `"08:30"` để ghép câu thông báo.
 * @param {string} gio
 * @returns {string}
 */
const gioNgan = (gio) => String(gio ?? '').slice(0, 5);

module.exports = { phutTrongNgay, doanTrongNgay, chongNhau, timKhungGioChongNhau, gioNgan };
