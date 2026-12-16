-- 017_phi_san_thu.down.sql
-- Gỡ đúng những gì 017 thêm vào. ⚠️ Xoá bảng `thanhtoan_phisan` là mất sổ phí sàn đã lập;
-- chỉ chạy khi thật sự muốn huỷ tính năng (DB-RO-01..07).

BEGIN;

DROP INDEX IF EXISTS idx_whl_stmdtl;
ALTER TABLE webhook_sepay_log DROP COLUMN IF EXISTS whl_stmdtl_ma;

DROP INDEX IF EXISTS idx_hdks_ttps;
ALTER TABLE hoadonkhachsan
  DROP CONSTRAINT IF EXISTS hoadonkhachsan_hdks_ttps_ma_fkey;
ALTER TABLE hoadonkhachsan DROP COLUMN IF EXISTS hdks_ttps_ma;

DROP TABLE IF EXISTS thanhtoan_phisan;

DROP INDEX IF EXISTS uq_ttnt_stmdtl_macdinh;
ALTER TABLE thongtinnhantien_stmdtdl
  DROP COLUMN IF EXISTS ttnt_stmdtl_webhook_secret_saved_at,
  DROP COLUMN IF EXISTS ttnt_stmdtl_webhook_secret,
  DROP COLUMN IF EXISTS ttnt_stmdtl_macdinh,
  DROP COLUMN IF EXISTS ttnt_stmdtl_chutaikhoan;

COMMIT;
