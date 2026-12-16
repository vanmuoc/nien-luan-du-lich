-- 020_phi_san_han_qr.down.sql
-- Gỡ cột hạn hiệu lực mã QR tất toán (PHISAN-13). Mất mốc hạn đang đếm — mã đang mở sẽ
-- được tính lại 15 phút từ lần đọc kế tiếp nếu chạy lại migration lên.

BEGIN;

ALTER TABLE thanhtoan_phisan
  DROP COLUMN IF EXISTS ttps_han_qr;

COMMIT;

-- Kiểm sau khi gỡ (phải trả 0):
--   SELECT COUNT(*) FROM information_schema.columns
--    WHERE table_name = 'thanhtoan_phisan' AND column_name = 'ttps_han_qr';
