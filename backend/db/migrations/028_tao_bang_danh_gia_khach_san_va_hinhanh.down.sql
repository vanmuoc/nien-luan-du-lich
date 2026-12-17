-- 028_tao_bang_danh_gia_khach_san_va_hinhanh.down.sql
-- HOÀN NGUYÊN migration 028: xoá 3 bảng ảnh, 2 cột thời điểm phản hồi và bảng
-- `danhgiakhachsan`. Chỉ dùng khi cần quay lại cấu trúc trước đây.
--
-- ⚠️ Xoá bảng/cột sẽ mất dữ liệu ảnh + nhận xét vệ sinh/phục vụ + thời điểm phản hồi.
-- Chạy xong migration này thì phần code 4 mục/ảnh phải được gỡ tương ứng.
-- AI KHÔNG tự chạy (DB-RO-03..05).

BEGIN;

DROP TABLE IF EXISTS hinhanhdanhgiakhachsan;
DROP TABLE IF EXISTS hinhanhdanhgiadichvuks;
DROP TABLE IF EXISTS hinhanhdanhgiaphong;

ALTER TABLE danhgiaphong
  DROP CONSTRAINT IF EXISTS danhgiaphong_phanhoi_time_chk;
ALTER TABLE danhgiaphong
  DROP COLUMN IF EXISTS dgp_phanhoi_thoidiem;

ALTER TABLE danhgiadichvuks
  DROP CONSTRAINT IF EXISTS danhgiadichvuks_phanhoi_time_chk;
ALTER TABLE danhgiadichvuks
  DROP COLUMN IF EXISTS dgdv_ks_phanhoi_thoidiem;

DROP TABLE IF EXISTS danhgiakhachsan;

COMMIT;

-- Kiểm sau khi chạy:
-- SELECT count(*) FROM information_schema.tables
--  WHERE table_schema = 'public'
--    AND table_name IN ('danhgiakhachsan', 'hinhanhdanhgiaphong',
--                       'hinhanhdanhgiadichvuks', 'hinhanhdanhgiakhachsan');  -- kỳ vọng 0
-- SELECT count(*) FROM information_schema.columns
--  WHERE table_schema = 'public'
--    AND column_name IN ('dgp_phanhoi_thoidiem', 'dgdv_ks_phanhoi_thoidiem');  -- kỳ vọng 0
