-- 039_checkin_khach.down.sql
-- HOÀN NGUYÊN migration 039: xoá bảng khách lưu trú thực tế `checkin_khach`.
-- Chỉ dùng khi cần quay lại cấu trúc trước đây.
--
-- ⚠️ Xoá bảng sẽ mất toàn bộ thông tin khách đã khai (không lấy lại được). Chạy xong thì
-- form khai khách trong hộp thoại nhận phòng / nút "Sửa khách" phải được tắt tương ứng.
-- AI KHÔNG tự chạy (DB-RO-03..05).

BEGIN;

DROP TABLE IF EXISTS checkin_khach;

COMMIT;

-- Kiểm sau khi chạy:
-- SELECT count(*) FROM information_schema.tables
--  WHERE table_schema = 'public' AND table_name = 'checkin_khach';            -- 0
