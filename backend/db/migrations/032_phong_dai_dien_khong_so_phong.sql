-- 032_phong_dai_dien_khong_so_phong.sql
-- DML + DDL: buộc phòng đại diện **không có** `phong_so` (số phòng vật lý).
--
-- Vì sao: `phong_so` là số/mã phòng **vật lý** (migration `010_phong_so.sql`), còn phòng
-- đại diện chỉ là "loại phòng" dùng để bán (`docs/YEU_CAU_KY_THUAT.md` §7.16 `TON-01`).
-- Cho đại diện giữ `phong_so` gây ba lỗi:
--   1. Chiếm mất một số phòng thật — `assertUniquePhongSo` kiểm trên **mọi** dòng `phong`.
--   2. Chi tiết đơn hiện sai số phòng — `chitiethd_phong.phong_ma` trỏ phòng đại diện,
--      join ra `phong_so` của đại diện chứ không phải phòng khách thực ở (`phong_da_dat`).
--   3. Nhân viên đọc nhầm đại diện là phòng vật lý (lưới tra cứu chỉ có phòng con).
--
-- Quyết định 17/12/2026 (`UC-KS-PHONG-03` §12): ép `phong_so = NULL` cho đại diện ở
-- cả 3 tầng: form nhập → validator/service → ràng buộc CSDL dưới đây.
--
-- Phạm vi dữ liệu: xoá `phong_so` của mọi dòng `is_dai_dien = TRUE`. DB dev hiện tại
-- không có phòng đại diện nào (chỉ 2 phòng độc lập) nên bước 2 tác động 0 dòng.
--
-- Dữ liệu thật ⇒ AI KHÔNG tự chạy (`DB-RO-02..05`): chỉ chạy khi chủ khách sạn đồng ý.
--
-- Chạy: psql -d ThuongMaiDienTuDuLich -f backend/db/migrations/032_phong_dai_dien_khong_so_phong.sql
-- Kiểm: SELECT COUNT(*) FROM phong WHERE is_dai_dien IS TRUE AND phong_so IS NOT NULL;  -- 0
--       SELECT conname, pg_get_constraintdef(oid) FROM pg_constraint
--        WHERE conrelid = 'public.phong'::regclass AND conname = 'chk_phong_so_dai_dien';

BEGIN;

-- 1) Xem trước (chạy riêng nếu muốn): các đại diện đang giữ số phòng.
--    SELECT phong_ma, phong_ten, phong_so, nhom_phong_ma
--      FROM phong
--     WHERE is_dai_dien IS TRUE AND phong_so IS NOT NULL;

-- 2) Dọn dữ liệu cũ: đại diện không được giữ số phòng vật lý.
--    (Migration 010 đã backfill `phong_so = phong_ten` cho mọi phòng, kể cả đại diện.)
UPDATE phong
   SET phong_so = NULL
 WHERE is_dai_dien IS TRUE
   AND phong_so IS NOT NULL;

-- 3) Ràng buộc: từ nay CSDL tự chặn, không phụ thuộc client.
ALTER TABLE phong DROP CONSTRAINT IF EXISTS chk_phong_so_dai_dien;
ALTER TABLE phong ADD CONSTRAINT chk_phong_so_dai_dien
  CHECK (is_dai_dien IS NOT TRUE OR phong_so IS NULL);

COMMIT;
