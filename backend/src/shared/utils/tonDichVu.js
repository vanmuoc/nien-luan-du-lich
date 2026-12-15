// src/shared/utils/tonDichVu.js
/**
 * Tồn dịch vụ theo ngày (UC-KH-DATPHONG-02).
 *
 * Quy ước chốt 15/12/2026:
 * - `cap` (`dichvuks.dvks_soluotphucphutoidatrongngay`) là **số suất tối đa mỗi ngày**.
 * - Bảng `dichvutonngay` chỉ giữ "còn lại" của ngày đã phát sinh; **thiếu dòng = còn đủ `cap`**.
 * - `con_lai = LEAST(dvtn_conlai, cap)`: khách sạn giảm trần thì ngày đã phát sinh cũng không
 *   vượt trần mới (đổi trần **không hồi tố**).
 * - `cap = 0` là dữ liệu cũ trước khi validator bắt buộc `>= 1` ⇒ đọc phòng thủ bằng
 *   `con_lai = null` (không giới hạn) để dịch vụ cũ vẫn chọn được.
 * - `da_dung = cap - con_lai`; chỉ để hiển thị, không lưu.
 */

/** Trần mỗi ngày: số nguyên không âm; dữ liệu bẩn ⇒ `0`. */
function chuanHoaCap(cap) {
  const so = Number(cap);
  if (!Number.isFinite(so)) return 0;
  return Math.max(0, Math.trunc(so));
}

/**
 * Bảng tồn của **một** dịch vụ cho danh sách ngày.
 *
 * @param {{cap:number|string, ngayList?:string[], conLaiTheoNgay?:Map<string, number>}} input
 *   `conLaiTheoNgay` là các dòng `dichvutonngay` đã gom theo ngày (thiếu ngày ⇒ đủ trần).
 * @returns {Array<{ngay:string, toi_da:number, da_dung:number, con_lai:number|null}>}
 */
function buildTonTheoNgay({ cap, ngayList = [], conLaiTheoNgay } = {}) {
  const toiDa = chuanHoaCap(cap);

  return ngayList.map((ngay) => {
    // Trần 0 (dữ liệu cũ) = không giới hạn ⇒ không chặn, không tính "đã dùng".
    if (toiDa <= 0) return { ngay, toi_da: 0, da_dung: 0, con_lai: null };

    const raw =
      conLaiTheoNgay && typeof conLaiTheoNgay.get === 'function'
        ? conLaiTheoNgay.get(ngay)
        : undefined;

    // Không có dòng ⇒ còn đủ trần. Có dòng ⇒ kẹp 0..trần.
    const conLai =
      raw === undefined || raw === null
        ? toiDa
        : Math.min(Math.max(0, Math.trunc(Number(raw) || 0)), toiDa);

    return { ngay, toi_da: toiDa, da_dung: toiDa - conLai, con_lai: conLai };
  });
}

/**
 * Gom rows `{ dvks_ma, ngay, con_lai }` của **nhiều** dịch vụ thành Map lồng nhau
 * `dvks_ma → (ngay → con_lai)` để service dựng tồn cho cả danh sách bằng một truy vấn.
 *
 * @param {Array<{dvks_ma:string, ngay:string, con_lai:number|string}>} rows
 * @returns {Map<string, Map<string, number>>}
 */
function gomTonTheoDichVu(rows = []) {
  const theoDichVu = new Map();

  for (const row of rows) {
    if (!row || !row.dvks_ma || !row.ngay) continue;
    const theoNgay = theoDichVu.get(row.dvks_ma) || new Map();
    const conLai = Number(row.con_lai);
    theoNgay.set(row.ngay, Number.isFinite(conLai) ? conLai : 0);
    theoDichVu.set(row.dvks_ma, theoNgay);
  }

  return theoDichVu;
}

module.exports = { buildTonTheoNgay, gomTonTheoDichVu };
