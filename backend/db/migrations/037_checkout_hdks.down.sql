-- 037_checkout_hdks.down.sql
-- LÙI migration 037: bỏ 3 cột trả phòng, CHECK, FK và index đi kèm.
-- Chỉ lùi được khi không còn dòng nào đã trả phòng; nếu còn, xoá dấu trả phòng trước:
--   UPDATE checkin_hdks SET cko_luc = NULL, cko_ghi_chu = NULL, cko_ks_ma = NULL
--    WHERE cko_luc IS NOT NULL;
--
-- AI KHÔNG tự chạy file này (DB-RO-03..05).
-- Chạy: psql -d ThuongMaiDienTuDuLich -f backend/db/migrations/037_checkout_hdks.down.sql

BEGIN;

DROP INDEX IF EXISTS idx_checkin_hdks_cko_ks_ma;

ALTER TABLE checkin_hdks
  DROP CONSTRAINT IF EXISTS checkin_hdks_cko_ks_ma_fkey;
ALTER TABLE checkin_hdks
  DROP CONSTRAINT IF EXISTS checkin_hdks_cko_luc_chk;

ALTER TABLE checkin_hdks
  DROP COLUMN IF EXISTS cko_ks_ma,
  DROP COLUMN IF EXISTS cko_ghi_chu,
  DROP COLUMN IF EXISTS cko_luc;

COMMIT;

-- KIỂM SAU KHI LÙI (chờ 0 dòng):
--   SELECT column_name FROM information_schema.columns
--    WHERE table_name = 'checkin_hdks' AND column_name LIKE 'cko%';
