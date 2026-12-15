// src/shared/utils/giaKhachTra.js

/**
 * Giá khách phải trả (UC-KH-GIA-01).
 *
 * `gia_phong.gp_giathue` và `gia_dich_vu.gdv_gia` là **giá khách sạn nhận**; khách trả thêm
 * phần phí sàn của ngành dịch vụ (`phichieckhausan.pcks_phantram`, mốc mới nhất, sàn
 * `ST00000002`). Mọi nơi khách nhìn thấy giá đều phải đi qua hàm này, không tự cộng ở FE.
 *
 * Không làm tròn lên nghìn (chốt 15/12/2026): số khách trả giữ đúng tới đồng. VND không có
 * đơn vị nhỏ hơn đồng nên chỉ `Math.round` để bỏ phần lẻ dưới 1 đồng do `numeric` của
 * PostgreSQL trả về chuỗi thập phân.
 *
 * Nhân trong không gian số nguyên `(giá × (100 + phí)) / 100` thay vì `giá * (1 + phí/100)`:
 * `799000 * 1.1` cho ra `878900.0000000001` và sẽ bị làm tròn sai ở các mức giá khác.
 *
 * @param {number|string|null|undefined} giaGoc giá khách sạn nhận (VND)
 * @param {number|string|null|undefined} phanTram % phí sàn, 0..100; thiếu/0 ⇒ giữ nguyên giá
 * @returns {number|null} giá khách trả; `null` khi không có giá để tính
 */
function giaKhachTra(giaGoc, phanTram) {
  if (giaGoc === null || giaGoc === undefined || giaGoc === '') return null;

  const goc = Number(giaGoc);
  if (!Number.isFinite(goc)) return null;

  const phanTramSo = Number(phanTram);
  if (!Number.isFinite(phanTramSo) || phanTramSo <= 0) return goc;

  return Math.round((goc * (100 + phanTramSo)) / 100);
}

module.exports = { giaKhachTra };
