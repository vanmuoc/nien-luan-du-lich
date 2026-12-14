-- ============================================================================
-- 005 — Thư viện ảnh phòng (UC-KS-PHONG-04)
-- ----------------------------------------------------------------------------
-- Bảng `hinhanhphong` đã có sẵn (haphong_ma, haphong_link, haphong_anhchinh,
-- haphong_mota, phong_ma) nhưng chưa có thứ tự hiển thị và chưa chặn nhiều
-- ảnh chính trên cùng một phòng. Migration này bổ sung:
--   1. `haphong_sothutu` — thứ tự ảnh trong thư viện (0 = đầu).
--   2. Unique index bảo đảm mỗi phòng chỉ có tối đa MỘT ảnh chính.
-- Bảng hiện không có dữ liệu nên không cần backfill.
-- ============================================================================

ALTER TABLE hinhanhphong
  ADD COLUMN IF NOT EXISTS haphong_sothutu integer NOT NULL DEFAULT 0;

CREATE UNIQUE INDEX IF NOT EXISTS ux_hinhanhphong_anhchinh
  ON hinhanhphong (phong_ma)
  WHERE haphong_anhchinh IS TRUE;

-- Kiểm tra sau khi chạy (kết quả mong đợi: 1 dòng cột mới + 1 index).
SELECT column_name, data_type, is_nullable, column_default
  FROM information_schema.columns
 WHERE table_schema = 'public'
   AND table_name = 'hinhanhphong'
   AND column_name = 'haphong_sothutu';

SELECT indexname, indexdef
  FROM pg_indexes
 WHERE schemaname = 'public'
   AND tablename = 'hinhanhphong'
   AND indexname = 'ux_hinhanhphong_anhchinh';
