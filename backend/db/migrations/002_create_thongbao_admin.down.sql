-- 002_create_thongbao_admin.down.sql
-- Hoàn tác migration 002 (chỉ dùng khi rollback chủ động).

BEGIN;

DROP TABLE IF EXISTS thongbao_admin_tepdinhkem;
DROP TABLE IF EXISTS thongbao_admin_hinhanh;
DROP TABLE IF EXISTS thongbao_admin_ks;
DROP TABLE IF EXISTS thongbao_admin;

COMMIT;
