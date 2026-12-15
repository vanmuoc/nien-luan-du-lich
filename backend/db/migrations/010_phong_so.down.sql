-- 010_phong_so.down.sql
-- Hoàn tác 010_phong_so.sql: bỏ ràng buộc, index và cột `phong_so`.
-- Dữ liệu `phong_ten` không bị thay đổi bởi migration 010 nên không cần khôi phục.

BEGIN;

ALTER TABLE phong DROP CONSTRAINT IF EXISTS chk_phong_so_bat_buoc;
DROP INDEX IF EXISTS idx_phong_so;
ALTER TABLE phong DROP COLUMN IF EXISTS phong_so;

COMMIT;
