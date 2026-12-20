// src/shared/utils/phongVohieu.js
/**
 * Trạng thái **"Vô Hiệu"** của phòng (UC-KS-VOHIEU-01, `VH-01..VH-12`).
 *
 * `phong` không có cột trạng thái hoạt động, nên "vô hiệu" biểu diễn bằng dòng
 * `chi_tiet_tt_phong` mã `TTP04`, hiệu lực `[hôm nay, 9999-12-31]`. Có **hai mức**:
 *
 * - **Theo ô** (phòng × khung giờ): đúng khung giờ đó có dòng `TTP04` (`VH-09`);
 * - **Cả phòng**: **mọi** khung giờ của khách sạn đều có dòng hiệu lực. Không có mã trạng thái
 *   riêng cho "cả phòng" — suy ra bằng đếm (`voHieuCaPhong`, `VH-10`).
 *
 * Mở lại = **xoá** dòng (không giữ lịch sử) nên mỗi (phòng, khung giờ) chỉ có một khoảng hiệu
 * lực tại một thời điểm.
 *
 * Phòng vật lý **kế thừa** trạng thái của phòng đại diện cùng `nhom_phong_ma` **theo đúng khung
 * giờ**: vô hiệu khung giờ ở đại diện thì mọi phòng con cũng nghỉ khung giờ đó, các khung giờ
 * khác vẫn bán (`VH-11`). Chỉ ghi dòng trên phòng đại diện.
 *
 * Cùng một điều kiện SQL phải dùng ở mọi nơi để không lệch nhau:
 * - `shared/utils/phongCongKhai.js` — ẩn khỏi trang khách (`WHERE_PHONG_CONG_KHAI`);
 * - `models/shared/phongDaDatModel.js` — phòng vật lý được gán cho đơn + trần bán;
 * - `models/khachhang/phongCongKhaiModel.js` — trần bán ở danh sách/tìm kiếm;
 * - `models/khachsan/tonPhongKSModel.js` — lưới tra cứu + cảnh báo.
 */

const { formatVnDate } = require('./donDatPhong');

/** Mã trạng thái phòng "Vô Hiệu" (dòng có sẵn trong `trang_thai_phong`). */
const TTP_VO_HIEU = 'TTP04';

/** Ngày kết thúc hiệu lực của một lần vô hiệu — coi như không có hạn. */
const NGAY_VO_HIEU_KET_THUC = '9999-12-31';

/**
 * Điều kiện SQL: phòng `alias` (bảng `phong` hoặc CTE có `phong_ma` + `nhom_phong_ma`) đang bị
 * vô hiệu tại ngày `bieuThucNgay` — **bất kỳ khung giờ nào** (bỏ `bieuThucKhungGio`) hoặc
 * **đúng khung giờ** `bieuThucKhungGio` (`VH-09`).
 *
 * Luôn gồm **chính phòng** và **phòng đại diện cùng nhóm** (kế thừa theo đúng khung giờ).
 *
 * @param {string} alias tên bảng/CTE, ví dụ `p`, `v`, `ban`
 * @param {string} [bieuThucNgay] biểu thức SQL ra `date`, mặc định `CURRENT_DATE`
 * @param {string|null} [bieuThucKhungGio] biểu thức SQL ra mã khung giờ (vd `kg.kg_ma`);
 *   `null` = xét mọi khung giờ
 * @returns {string} mệnh đề `EXISTS (...)` dùng được trong `WHERE`/`SELECT`
 */
function dangVoHieu(alias = 'p', bieuThucNgay = 'CURRENT_DATE', bieuThucKhungGio = null) {
  const locKhungGio = bieuThucKhungGio ? `\n              AND c.kg_ma = ${bieuThucKhungGio}` : '';
  return `EXISTS (
           SELECT 1
             FROM chi_tiet_tt_phong c
             JOIN phong pv ON pv.phong_ma = c.phong_ma
            WHERE c.ttp_ma = '${TTP_VO_HIEU}'
              AND ${bieuThucNgay} BETWEEN c.ttp_thoidiembd AND c.ttp_thoidiemkt${locKhungGio}
              AND (pv.phong_ma = ${alias}.phong_ma
                   OR (${alias}.nhom_phong_ma IS NOT NULL
                       AND pv.nhom_phong_ma = ${alias}.nhom_phong_ma
                       AND pv.is_dai_dien IS TRUE)))`;
}

/**
 * Điều kiện SQL: phòng `alias` bị vô hiệu **toàn bộ** — khách sạn có ít nhất một khung giờ và
 * **mọi** khung giờ của khách sạn đều đang vô hiệu (`VH-10`). Suy ra bằng đếm, không dùng mã
 * trạng thái riêng.
 *
 * `alias` phải có `phong_ma` trỏ tới một dòng `phong` (để lần ra `ks_ma` qua tầng/khu).
 *
 * @param {string} alias tên bảng/CTE
 * @param {string} [bieuThucNgay] biểu thức SQL ra `date`
 * @returns {string} biểu thức boolean dùng được trong `WHERE`/`SELECT`
 */
function voHieuCaPhong(alias = 'p', bieuThucNgay = 'CURRENT_DATE') {
  return `(SELECT COUNT(*) > 0
             AND COUNT(*) FILTER (
                   WHERE NOT ${dangVoHieu(alias, bieuThucNgay, 'kg.kg_ma')}
                 ) = 0
             FROM phong_khung_gio kg
             JOIN phong pk ON pk.phong_ma = ${alias}.phong_ma
             JOIN tang t ON t.tang_stt = pk.tang_stt
             JOIN khu k ON k.khu_ma = t.khu_ma
            WHERE kg.ks_ma = k.ks_ma)`;
}

/** Phủ định của `voHieuCaPhong` — phòng **còn bán được ít nhất một khung giờ**. */
function khongVoHieu(alias = 'p', bieuThucNgay = 'CURRENT_DATE') {
  return `NOT ${voHieuCaPhong(alias, bieuThucNgay)}`;
}

/**
 * Điều kiện SQL: **chính** phòng `alias` có dòng `TTP04` (không tính kế thừa) — bất kỳ khung
 * giờ nào, hoặc đúng khung giờ `bieuThucKhungGio`.
 *
 * Dùng để phân biệt "phòng tự bị vô hiệu" với "nhóm bị vô hiệu" và để biết còn dòng riêng nào
 * cần mở lại.
 */
function tuVoHieu(alias = 'p', bieuThucNgay = 'CURRENT_DATE', bieuThucKhungGio = null) {
  const locKhungGio = bieuThucKhungGio ? `\n              AND c.kg_ma = ${bieuThucKhungGio}` : '';
  return `EXISTS (
           SELECT 1
             FROM chi_tiet_tt_phong c
            WHERE c.ttp_ma = '${TTP_VO_HIEU}'
              AND c.phong_ma = ${alias}.phong_ma
              AND ${bieuThucNgay} BETWEEN c.ttp_thoidiembd AND c.ttp_thoidiemkt${locKhungGio})`;
}

/**
 * Câu lỗi `409` khi phòng còn đơn/giữ chỗ từ hôm nay (`VH-04`).
 * `rows` là kết quả `PhongVohieuModel.getDonTuHomNay` (mỗi dòng một suất).
 *
 * @param {Array<{ngay:string, kg_ten?:string, hdks_ma?:string}>} rows
 * @param {number} [toiDa] số suất liệt kê, phần còn lại ghi "và N suất khác"
 * @returns {string} chuỗi rỗng khi không có đơn nào
 */
function moTaDonChan(rows = [], toiDa = 3) {
  if (!rows.length) return '';

  const dau = rows
    .slice(0, toiDa)
    .map((row) => {
      const phan = [formatVnDate(row.ngay)];
      if (row.kg_ten) phan.push(row.kg_ten);
      if (row.hdks_ma) phan.push(row.hdks_ma);
      return phan.join(' · ');
    })
    .join('; ');
  const con = rows.length - toiDa;

  return `Chưa vô hiệu được vì còn đơn từ hôm nay: ${dau}${
    con > 0 ? `; và ${con} suất khác` : ''
  }. Huỷ hoặc trả các đơn này trước.`;
}

module.exports = {
  TTP_VO_HIEU,
  NGAY_VO_HIEU_KET_THUC,
  dangVoHieu,
  voHieuCaPhong,
  khongVoHieu,
  tuVoHieu,
  moTaDonChan,
};
