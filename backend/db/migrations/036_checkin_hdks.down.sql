-- 036_checkin_hdks.down.sql
-- HOÀN NGUYÊN migration 036: xoá bảng nhận phòng thực tế `checkin_hdks`.
-- Chỉ dùng khi cần quay lại cấu trúc trước đây.
--
-- ⚠️ Xoá bảng sẽ mất toàn bộ dấu nhận phòng đã ghi (không lấy lại được). Chạy xong thì
-- màn Lễ tân + phần nhận phòng trong chi tiết đơn phải được tắt tương ứng.
-- AI KHÔNG tự chạy (DB-RO-03..05).

BEGIN;

DROP TABLE IF EXISTS checkin_hdks;

COMMIT;

-- Kiểm sau khi chạy:
-- SELECT count(*) FROM information_schema.tables
--  WHERE table_schema = 'public' AND table_name = 'checkin_hdks';            -- 0
