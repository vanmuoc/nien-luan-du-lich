-- 020_phi_san_han_qr.sql
-- Mã QR tất toán phí sàn chỉ hiện **15 phút** mỗi lần mở/tạo lại (PHISAN-13,
-- UC-KS-PHISAN-01).
--
-- Chạy SAU 018 (018 đã tạo `thanhtoan_phisan.ttps_han` + unique `uq_ttps_ks_mo`).
-- ⚠️ AI chỉ soạn file, người dùng tự chạy (DB-RO-01..07).
--
-- `ttps_han_qr` = mốc hết hiệu lực của **mã QR** (không phải hạn trả phí sàn — hạn trả
-- vẫn là `ttps_han`). `NULL` = khách sạn chưa mở phiếu lần nào ⇒ lần đọc đầu tiên đặt
-- `now() + 15 phút`. **Không backfill**: phiếu đang mở không bị "hết hạn" oan khi vừa
-- chạy migration.
--
-- Hết hạn mã chỉ **ẩn ảnh QR** ở màn khách sạn và hiện nút "Tạo mã mới"; webhook vẫn ghi
-- nhận tiền về muộn (`PHISAN-09`), số tiền/nội dung chuyển khoản không đổi.
--
-- Lệnh chạy (người dùng, từ thư mục gốc repo):
--   psql -h localhost -p 5432 -U postgres -d ThuongMaiDienTuDuLich -f backend/db/migrations/020_phi_san_han_qr.sql
-- Gỡ:
--   psql -h localhost -p 5432 -U postgres -d ThuongMaiDienTuDuLich -f backend/db/migrations/020_phi_san_han_qr.down.sql

BEGIN;

ALTER TABLE thanhtoan_phisan
  ADD COLUMN IF NOT EXISTS ttps_han_qr timestamp without time zone;

COMMENT ON COLUMN thanhtoan_phisan.ttps_han_qr IS
  'Mốc hết hiệu lực mã QR tất toán = now() + 15 phút (PHISAN-13). NULL = chưa mở lần nào; hết hạn chỉ ẩn QR, không chặn nhận tiền.';

COMMIT;

-- Kiểm sau khi chạy:
--   SELECT column_name, data_type, is_nullable
--     FROM information_schema.columns
--    WHERE table_name = 'thanhtoan_phisan' AND column_name = 'ttps_han_qr';   -- đúng 1 dòng, timestamp
--   SELECT ttps_ma, ttps_trangthai, ttps_han, ttps_han_qr
--     FROM thanhtoan_phisan ORDER BY ttps_ma;                                  -- ttps_han_qr = NULL
