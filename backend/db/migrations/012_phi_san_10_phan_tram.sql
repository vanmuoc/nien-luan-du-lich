-- 012_phi_san_10_phan_tram.sql
-- UC-KH-GIA-01 / GIA-01..08 (15/12/2026)
--
-- `gia_phong.gp_giathue` và `gia_dich_vu.gdv_gia` là **giá khách sạn nhận**; khách trả =
-- giá × (1 + phí sàn). Dữ liệu test đang để `pcks_phantram = 100` cho 2 ngành của sàn
-- `ST00000002` nên giá khách thấy bị gấp đôi.
--
-- `phichieckhausan` là bảng **lịch sử**: chỉ INSERT mốc mới, KHÔNG UPDATE dòng cũ (GIA-07).
-- 2 dòng 100% ngày 2026-11-11 giữ nguyên làm lịch sử; mốc mới nhất (NOW()) là mốc có hiệu lực.
--
-- Chạy:  psql -d ThuongMaiDienTuDuLich -f backend/db/migrations/012_phi_san_10_phan_tram.sql
-- Kiểm:  SELECT * FROM phichieckhausan ORDER BY ndv_ma, pcks_thoidiem DESC;

INSERT INTO phichieckhausan (pcks_thoidiem, ndv_ma, stmdtl_ma, pcks_phantram)
VALUES (NOW(), 'NDV_2537', 'ST00000002', 10.00),
       (NOW(), 'NDV_4043', 'ST00000002', 10.00);
