-- 012_phi_san_10_phan_tram.down.sql
-- Gỡ đúng 2 mốc 10% đã chèn bởi 012_phi_san_10_phan_tram.sql (giữ lại 2 mốc 100% cũ).
-- Chạy: psql -d ThuongMaiDienTuDuLich -f backend/db/migrations/012_phi_san_10_phan_tram.down.sql

DELETE FROM phichieckhausan
 WHERE stmdtl_ma = 'ST00000002'
   AND ndv_ma IN ('NDV_2537', 'NDV_4043')
   AND pcks_phantram = 10.00
   AND pcks_thoidiem >= TIMESTAMP '2026-12-15 00:00:00';
