-- 007_khachhang_dc_ma_nullable.sql
-- Cho phép tạo tài khoản khách hàng chưa cần địa chỉ (UC-KH-TAIKHOAN-01).
-- Chạy lại nhiều lần vẫn an toàn. Bảng khachhang hiện 0 dòng.
BEGIN;

ALTER TABLE khachhang ALTER COLUMN dc_ma DROP NOT NULL;

COMMIT;
