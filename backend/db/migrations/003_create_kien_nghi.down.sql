-- 003_create_kien_nghi.down.sql
-- Gỡ đúng những gì 003_create_kien_nghi.sql tạo ra, theo thứ tự ngược khóa ngoại.
-- Chạy file này sẽ XÓA toàn bộ kiến nghị, tin nhắn, ảnh và tệp đính kèm.

BEGIN;

DROP TABLE IF EXISTS kiennghi_tepdinhkem;
DROP TABLE IF EXISTS kiennghi_hinhanh;
DROP TABLE IF EXISTS kiennghi_traodoi;
DROP TABLE IF EXISTS kiennghi;
DROP TABLE IF EXISTS trang_thai_kien_nghi;

COMMIT;
