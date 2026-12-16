-- 018_phi_san_han_tra.down.sql
-- Gỡ đúng những gì 018 thêm vào (trả về trạng thái sau 017).
-- ⚠️ Tạo lại `uq_ttps_ks_ky` có thể lỗi nếu mỗi khách sạn đang có nhiều hơn một phiếu
-- trong cùng một tháng (luật 018 cho phép). Khi đó phải xử lý phiếu trùng trước.

BEGIN;

DROP INDEX IF EXISTS idx_ttps_han;
DROP INDEX IF EXISTS uq_ttps_ks_mo;
ALTER TABLE thanhtoan_phisan DROP COLUMN IF EXISTS ttps_han;

CREATE UNIQUE INDEX IF NOT EXISTS uq_ttps_ks_ky
  ON thanhtoan_phisan (ks_ma, ttps_ky);

DROP INDEX IF EXISTS idx_hdks_phisan_han;
ALTER TABLE hoadonkhachsan DROP COLUMN IF EXISTS hdks_phisan_han;

COMMIT;
