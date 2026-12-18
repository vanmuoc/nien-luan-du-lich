-- 037_checkout_hdks.sql
-- MỤC ĐÍCH: thêm giờ **trả phòng thực tế** cho từng suất đã nhận phòng, để màn "Lễ tân"
-- báo được suất nào đã trả, trả lúc mấy giờ, và suất nào còn ở mà đã quá giờ trả.
-- Hợp đồng: docs/YEU_CAU_KY_THUAT.md §7.19 CI-13..CI-20,
-- docs/use-cases/UC-KS-TRAPHONG-01.md.
--
-- Bối cảnh: bảng `checkin_hdks` (migration 036) đã ghi nhận phòng theo suất
-- `(hdks_ma, pdd_donvi)` nhưng chưa có chỗ ghi **trả phòng**. Trả phòng không sinh
-- trạng thái `trangthaidon` mới (CI-17), không nhả tồn, không hoàn tiền (CI-20) — chỉ
-- thêm 3 cột vào đúng dòng nhận phòng của suất.
--
-- Nội dung:
--   1. `cko_luc` (giờ server bấm trả phòng), `cko_ghi_chu`, `cko_ks_ma` (khách sạn ghi nhận).
--   2. CHECK `cko_luc IS NULL OR cko_luc >= cki_luc`: không thể trả trước khi nhận.
--   3. FK `cko_ks_ma` -> `khachsan` ON DELETE SET NULL + index cho FK (BE-SQL-04).
--
-- AI KHÔNG tự chạy file này (DB-RO-03..05). Đổi cấu trúc bằng file `.down.sql`.
-- Lưu ý: file này CHỈ thêm 3 cột + 1 CHECK + 1 FK + 1 index vào `checkin_hdks`;
-- KHÔNG sửa bảng khác, KHÔNG backfill, KHÔNG xoá dòng nào.
--
-- Chạy:  psql -d ThuongMaiDienTuDuLich -f backend/db/migrations/037_checkout_hdks.sql
-- Lùi:   psql -d ThuongMaiDienTuDuLich -f backend/db/migrations/037_checkout_hdks.down.sql

BEGIN;

ALTER TABLE checkin_hdks
  ADD COLUMN IF NOT EXISTS cko_luc     timestamp,
  ADD COLUMN IF NOT EXISTS cko_ghi_chu text,
  ADD COLUMN IF NOT EXISTS cko_ks_ma   varchar(10);

-- Trả phòng không thể xảy ra trước giờ nhận phòng của chính suất đó.
ALTER TABLE checkin_hdks
  DROP CONSTRAINT IF EXISTS checkin_hdks_cko_luc_chk;
ALTER TABLE checkin_hdks
  ADD CONSTRAINT checkin_hdks_cko_luc_chk
  CHECK (cko_luc IS NULL OR cko_luc >= cki_luc);

ALTER TABLE checkin_hdks
  DROP CONSTRAINT IF EXISTS checkin_hdks_cko_ks_ma_fkey;
ALTER TABLE checkin_hdks
  ADD CONSTRAINT checkin_hdks_cko_ks_ma_fkey
  FOREIGN KEY (cko_ks_ma) REFERENCES khachsan (ks_ma)
  ON UPDATE CASCADE ON DELETE SET NULL;

-- BE-SQL-04: FK phải có index riêng.
CREATE INDEX IF NOT EXISTS idx_checkin_hdks_cko_ks_ma
  ON checkin_hdks (cko_ks_ma);

COMMENT ON COLUMN checkin_hdks.cko_luc IS
  'Thời điểm lễ tân bấm trả phòng, giờ server; NULL = suất còn đang ở (CI-14).';
COMMENT ON COLUMN checkin_hdks.cko_ghi_chu IS
  'Ghi chú của lần trả phòng (áp cho mọi suất lưu cùng lượt).';
COMMENT ON COLUMN checkin_hdks.cko_ks_ma IS
  'Khách sạn ghi nhận trả phòng (lấy từ token); NULL nếu khách sạn bị xoá.';

COMMIT;

-- ============================================================
-- KIỂM SAU KHI CHẠY (chạy tay, không tự động)
-- ============================================================
-- 1) Ba cột mới (chờ 3 dòng: timestamp, text, character varying):
--    SELECT column_name, data_type FROM information_schema.columns
--     WHERE table_name = 'checkin_hdks' AND column_name LIKE 'cko%' ORDER BY column_name;
-- 2) Ràng buộc mới (chờ 2 dòng: checkin_hdks_cko_luc_chk, checkin_hdks_cko_ks_ma_fkey):
--    SELECT conname FROM pg_constraint
--     WHERE conrelid = 'checkin_hdks'::regclass AND conname LIKE '%cko%' ORDER BY conname;
-- 3) Index FK (chờ 1 dòng: idx_checkin_hdks_cko_ks_ma):
--    SELECT indexname FROM pg_indexes
--     WHERE tablename = 'checkin_hdks' ORDER BY indexname;
-- 4) Chưa có dòng nào bị đánh dấu trả phòng (chờ 0):
--    SELECT count(*) FROM checkin_hdks WHERE cko_luc IS NOT NULL;
