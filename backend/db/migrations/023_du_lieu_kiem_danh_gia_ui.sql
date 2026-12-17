-- 023_du_lieu_kiem_danh_gia_ui.sql
-- MỤC ĐÍCH: dữ liệu KIỂM THỬ cho chức năng đánh giá (UC-KH-DANHGIA-01) — không phải schema.
--
-- Tạo thêm một khung giờ **gần giờ hiện tại** (18:00 - 20:00) cho KS0000001 và
-- một dòng giá cho phòng P0000132 đúng **hôm nay**, để có thể đặt phòng ngay trên
-- giao diện khách rồi kiểm luồng gửi đánh giá.
--
-- `gp_ten_dot` phải là **MẶC ĐỊNH** — màn khách chỉ vẽ đợt giá `MẶC ĐỊNH`, đợt khác
-- (khuyến mãi) sẽ bị ẩn và ô giá hiện “Chưa có giá”.
-- Trần bán: `gia_phong.so_luong` = 2 (xem `shared/utils/tonPhong.js`).
-- Dọn bằng `025_don_dep_kiem_danh_gia_ui.sql`.
--
-- Thứ tự kiểm: chạy 023 → đặt phòng trên `/phong/P0000132` (khung 18:00-20:00) →
-- đánh dấu đơn đã thanh toán + lùi ngày bằng `024_du_lieu_kiem_danh_gia_ui.sql`.

BEGIN;

INSERT INTO phong_khung_gio (kg_ma, kg_ten, kg_checkin, kg_checkout, ks_ma)
VALUES ('KG00000007', '18:00 - 20:00 2T', TIME '18:00', TIME '20:00', 'KS0000001');

INSERT INTO gia_phong
  (gp_thoidiem, gp_giathue, phong_ma, kg_ma, gp_ten_dot,
   gp_ngaybatdau, gp_ngayketthuc, so_luong)
VALUES
  (CURRENT_DATE, 70000, 'P0000132', 'KG00000007', 'MẶC ĐỊNH',
   CURRENT_DATE, CURRENT_DATE, 2);

COMMIT;

-- Kiểm: phải trả 1 dòng khung giờ và 1 dòng giá.
-- SELECT * FROM phong_khung_gio WHERE kg_ma = 'KG00000007';
-- SELECT gp_id, phong_ma, kg_ma, gp_giathue, gp_ngaybatdau, gp_ngayketthuc, so_luong
--   FROM gia_phong WHERE kg_ma = 'KG00000007';
