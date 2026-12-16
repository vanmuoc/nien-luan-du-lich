-- 015_thanh_toan_qr.down.sql
-- Hoàn nguyên migration 015 (thanh toán QR + webhook SePay).
--
-- ⚠️ XOÁ DỮ LIỆU: chạy file này sẽ mất toàn bộ giao dịch QR, nhật ký webhook và cấu
-- hình tài khoản nhận tiền. Chỉ dùng khi thật sự cần quay lại trạng thái trước 015.
-- `hdks_phisan` được đổi tên trả về `hdks_tongtienchieckhau` (giữ số liệu phí sàn).

BEGIN;

-- 8. Trạng thái đơn TTD02 (chỉ xoá khi chưa có đơn nào dùng)
DELETE FROM trangthaidon
 WHERE ttd_ma = 'TTD02'
   AND NOT EXISTS (SELECT 1 FROM chitiettrangthai_hdks WHERE ttd_ma = 'TTD02');

-- 7. Nhật ký webhook
DROP TABLE IF EXISTS webhook_sepay_log;

-- 6. Trạng thái tiền của hoá đơn
DROP INDEX IF EXISTS idx_hdks_cho_tt;
ALTER TABLE hoadonkhachsan DROP CONSTRAINT IF EXISTS chk_hdks_trangthai_tt;
ALTER TABLE hoadonkhachsan
  DROP COLUMN IF EXISTS hdks_hanthanhtoan,
  DROP COLUMN IF EXISTS hdks_trangthai_tt;

-- 5. Giao dịch QR
DROP TABLE IF EXISTS thanhtoan_hdks;

-- 4. Tài khoản nhận tiền
DROP TABLE IF EXISTS thongtinnhantien_khachsan;

-- 3. Mã BIN: giữ lại cột `nhg_bin` (dữ liệu danh mục, không gây hại); xoá nếu cần:
--     ALTER TABLE nganhang DROP COLUMN IF EXISTS nhg_bin;

-- 2. Phương thức thanh toán
DELETE FROM phuongthucthanhtoan WHERE pttt_ma IN ('PTTT01', 'PTTT02');

-- 1. Phí sàn
ALTER TABLE hoadonkhachsan DROP CONSTRAINT IF EXISTS chk_hdks_phisan;
ALTER TABLE hoadonkhachsan RENAME COLUMN hdks_phisan TO hdks_tongtienchieckhau;

COMMIT;
