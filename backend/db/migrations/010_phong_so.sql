-- 010_phong_so.sql
-- Tách "tên vật lý" (số phòng) khỏi "tên hiển thị" của phòng (UC-KS-PHONG-03).
--
--   phong_ten = tên hiển thị, khách nhìn thấy   (VD: Phòng Giường Đơn)
--   phong_so  = số/mã phòng vật lý              (VD: AA.104)
--
-- Quyết định 15/12/2026:
--   - Giai đoạn 1 **chỉ tách cột, chưa đổi tên hiển thị**: backfill `phong_so = phong_ten`
--     để mọi thứ đang hiển thị giữ nguyên.
--   - `phong_so` **bắt buộc trừ phòng đại diện** (`is_dai_dien = TRUE` được phép NULL),
--     ràng buộc bằng CHECK ở CSDL và kiểm thêm ở validator/service để báo lỗi thân thiện.
--   - Không đặt UNIQUE ở CSDL: `phong` không có `ks_ma`, phạm vi "không trùng trong cùng
--     khách sạn" phải đi qua `tang` → `khu` nên tiếp tục kiểm ở service như hiện nay.

BEGIN;

ALTER TABLE phong ADD COLUMN IF NOT EXISTS phong_so varchar(50);

COMMENT ON COLUMN phong.phong_so IS
  'Số/mã phòng vật lý (VD AA.104). Bắt buộc với phòng độc lập và phòng vật lý; được trống với phòng đại diện.';

-- Backfill: giữ nguyên tên cũ, chưa đổi tên hiển thị
UPDATE phong SET phong_so = phong_ten WHERE phong_so IS NULL;

-- Bắt buộc trừ phòng đại diện (chạy lại nhiều lần vẫn an toàn)
ALTER TABLE phong DROP CONSTRAINT IF EXISTS chk_phong_so_bat_buoc;
ALTER TABLE phong
  ADD CONSTRAINT chk_phong_so_bat_buoc
  CHECK (phong_so IS NOT NULL OR is_dai_dien IS TRUE);

-- Tìm/sắp xếp theo số phòng, không phân biệt hoa thường
CREATE INDEX IF NOT EXISTS idx_phong_so ON phong (LOWER(phong_so));

-- Kiểm sau khi chạy:
--   SELECT COUNT(*) AS tong, COUNT(phong_so) AS co_so_phong FROM phong;
--   SELECT phong_ma, phong_ten, phong_so, is_dai_dien, nhom_phong_ma
--     FROM phong ORDER BY phong_ma;

COMMIT;
