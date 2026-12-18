-- 046_checkin_dvks.down.sql
-- HOÀN NGUYÊN migration 046: xoá bảng nhận dịch vụ thực tế `checkin_dvks` và index
-- `idx_cthd_dvks_ngay` (thêm ở migration 046).
-- Chỉ dùng khi cần quay lại cấu trúc trước đây.
--
-- ⚠️ Xoá bảng sẽ mất toàn bộ dấu nhận dịch vụ đã ghi (không lấy lại được). Chạy xong thì
-- API + giao diện nhận dịch vụ phải được tắt tương ứng.
-- AI KHÔNG tự chạy (DB-RO-03..05).

BEGIN;

DROP TABLE IF EXISTS checkin_dvks;
DROP INDEX IF EXISTS idx_cthd_dvks_ngay;

COMMIT;

-- Kiểm sau khi chạy:
-- SELECT count(*) FROM information_schema.tables
--  WHERE table_schema = 'public' AND table_name = 'checkin_dvks';               -- 0
-- SELECT count(*) FROM pg_indexes
--  WHERE tablename = 'chitiethd_dvks' AND indexname = 'idx_cthd_dvks_ngay';     -- 0
