-- 007_khachhang_dc_ma_nullable.down.sql
BEGIN;

-- Chạy sau khi đã xử lý các dòng NULL (khachhang hiện 0 dòng).
UPDATE khachhang
   SET dc_ma = (SELECT dc_ma FROM dia_chi ORDER BY dc_ma LIMIT 1)
 WHERE dc_ma IS NULL;

ALTER TABLE khachhang ALTER COLUMN dc_ma SET NOT NULL;

COMMIT;
