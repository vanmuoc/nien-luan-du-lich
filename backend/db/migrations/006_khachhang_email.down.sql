-- 006_khachhang_email.down.sql
BEGIN;

DROP INDEX IF EXISTS uq_khachhang_kh_email;

ALTER TABLE khachhang DROP CONSTRAINT IF EXISTS chk_kh_email;

ALTER TABLE khachhang DROP COLUMN IF EXISTS kh_email;

COMMIT;
