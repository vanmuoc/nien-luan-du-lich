// src/shared/utils/duyetPhongTrangThai.js
/**
 * Mã trạng thái duyệt phòng (`trang_thai_duyet_phong`) và quy tắc tự chuyển
 * trạng thái khi khách sạn sửa dữ liệu bán (`BE-BR-05`).
 *
 * Hàm thuần, không truy vấn CSDL ⇒ test được bằng `node:test`.
 */

const TTDP = Object.freeze({
  CHUA_GUI: 'TTDP01', // Chưa gửi duyệt
  CHO_DUYET: 'TTDP02', // Chờ duyệt
  DA_DUYET: 'TTDP03', // Đã duyệt
  DINH_CHI: 'TTDP04', // Đình chỉ
});

/**
 * Sửa dữ liệu bán của phòng (thông tin phòng, tiện nghi, ảnh phòng) có phải
 * đưa phòng về **Chờ duyệt** không (`BE-BR-05`).
 *
 * Chốt 17/12/2026 (áp dụng cho cả 3 đường ghi: `PUT /api/phong/:id`,
 * tiện nghi phòng, ảnh phòng):
 * - `TTDP03` (đã duyệt): chuyển `TTDP02` để sàn duyệt lại.
 * - `TTDP01` (chưa gửi duyệt): giữ nguyên để khách sạn tự bấm **Gửi duyệt**
 *   khi đã hoàn tất hồ sơ, không bị đẩy sang chờ duyệt ngoài ý muốn.
 * - `TTDP02` (đang chờ): giữ nguyên, không sinh dòng trạng thái trùng.
 * - `TTDP04` (đình chỉ): giữ nguyên án phạt; khách sạn muốn bán lại thì tự
 *   bấm **Gửi duyệt** (API cho phép `TTDP04 → TTDP02`).
 * - Không có dòng trạng thái: không ghi gì.
 *
 * @param {string|null|undefined} current `ttdp_ma` hiệu lực của phòng đại diện.
 * @returns {boolean} `true` khi phải ghi bản ghi `TTDP02`.
 */
function phaiDuyetLai(current) {
  return current === TTDP.DA_DUYET;
}

/**
 * Trạng thái hiện tại có được bấm **Gửi duyệt** không (`UC-KS-PHONG-01` §3).
 *
 * Phòng **chưa có dòng** `chi_tiet_tt_duyet_phong` được coi là **Chưa gửi duyệt**
 * (`TTDP01`) — cùng cách `EFFECTIVE_STATUS_JOIN` và `countByKhuTang` coi `NULL` là
 * chưa gửi — nên vẫn gửi duyệt được. Trước đây service chỉ nhận `TTDP01`/`TTDP04`
 * khiến phòng dữ liệu seed/import hiện *Chưa gửi duyệt* mà bấm lại bị `409`.
 *
 * @param {string|null|undefined} current `ttdp_ma` mới nhất của phòng đại diện
 * @returns {boolean}
 */
function choPhepGuiDuyet(current) {
  return !current || current === TTDP.CHUA_GUI || current === TTDP.DINH_CHI;
}

/** Tên cũ (chỉ áp cho tiện nghi) — giữ để không vỡ chỗ đang import. */
const phaiDuyetLaiKhiSuaTienNghi = phaiDuyetLai;

module.exports = { TTDP, phaiDuyetLai, phaiDuyetLaiKhiSuaTienNghi, choPhepGuiDuyet };
