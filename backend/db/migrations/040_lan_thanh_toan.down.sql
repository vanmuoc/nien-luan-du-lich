-- 040_lan_thanh_toan.down.sql
-- Lùi migration 040: bỏ FK bảo vệ rồi xoá bảng `lan_thanh_toan`.
--
-- ⚠️ Xoá bảng này làm **mất lịch sử mã TT**; sau khi lùi, mã TT có thể bị cấp lại và khách
-- chuyển tiền muộn theo nội dung cũ sẽ khớp nhầm đơn mới. Chỉ lùi khi thật sự cần.
-- Code backend mới (đọc `lan_thanh_toan`) sẽ lỗi sau khi lùi ⇒ lùi code trước, DB sau.
--
-- Chạy: psql -d ThuongMaiDienTuDuLich -f backend/db/migrations/040_lan_thanh_toan.down.sql

BEGIN;

ALTER TABLE thanhtoan_hdks
  DROP CONSTRAINT IF EXISTS thanhtoan_hdks_tt_ma_ltt_fkey;

DROP TABLE IF EXISTS lan_thanh_toan;

COMMIT;

-- KIỂM: SELECT count(*) FROM information_schema.tables
--        WHERE table_schema = 'public' AND table_name = 'lan_thanh_toan';   -- 0
