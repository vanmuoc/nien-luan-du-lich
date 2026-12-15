-- 006_khachhang_email.sql
-- Thêm email đăng nhập cho khách hàng (UC-KH-TAIKHOAN-01).
-- Chạy lại nhiều lần vẫn an toàn (idempotent). Bảng khachhang hiện 0 dòng.
BEGIN;

ALTER TABLE khachhang ADD COLUMN IF NOT EXISTS kh_email varchar(100);

-- CHECK định dạng email: chỉ thêm nếu chưa có (tránh lỗi khi chạy lại).
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conname = 'chk_kh_email'
       AND conrelid = 'khachhang'::regclass
  ) THEN
    ALTER TABLE khachhang
      ADD CONSTRAINT chk_kh_email
      CHECK (kh_email IS NULL OR kh_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$');
  END IF;
END
$$;

-- Unique theo LOWER(kh_email): chặn trùng khác hoa/thường ngay ở DB.
CREATE UNIQUE INDEX IF NOT EXISTS uq_khachhang_kh_email
  ON khachhang (LOWER(kh_email))
  WHERE kh_email IS NOT NULL;

COMMIT;
