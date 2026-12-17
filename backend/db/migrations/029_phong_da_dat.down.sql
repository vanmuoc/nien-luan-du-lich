-- 029_phong_da_dat.down.sql
-- HOÀN NGUYÊN migration 029: xoá bảng gán phòng vật lý `phong_da_dat`.
-- Chỉ dùng khi cần quay lại cấu trúc trước đây.
--
-- ⚠️ Xoá bảng sẽ mất toàn bộ lịch sử gán phòng vật lý (kể cả phần backfill từ đơn cũ).
-- Chạy xong migration này thì phần code gán/nhả phòng + màn tra cứu phải được gỡ tương ứng.
-- AI KHÔNG tự chạy (DB-RO-03..05).

BEGIN;

DROP TABLE IF EXISTS phong_da_dat;

COMMIT;

-- Kiểm sau khi chạy:
-- SELECT count(*) FROM information_schema.tables
--  WHERE table_schema = 'public' AND table_name = 'phong_da_dat';            -- 0
