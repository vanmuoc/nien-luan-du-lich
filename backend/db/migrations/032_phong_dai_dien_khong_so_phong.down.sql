-- 032_phong_dai_dien_khong_so_phong.down.sql
-- Gỡ ràng buộc thêm ở migration 032. KHÔNG khôi phục được `phong_so` đã bị xoá.
--
-- Chạy: psql -d ThuongMaiDienTuDuLich -f backend/db/migrations/032_phong_dai_dien_khong_so_phong.down.sql

BEGIN;

ALTER TABLE phong DROP CONSTRAINT IF EXISTS chk_phong_so_dai_dien;

COMMIT;
