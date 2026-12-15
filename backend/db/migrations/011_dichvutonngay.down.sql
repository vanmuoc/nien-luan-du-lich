-- 011_dichvutonngay.down.sql
-- Gỡ bảng tồn dịch vụ theo ngày. Chỉ dùng khi hoàn nguyên 011_dichvutonngay.sql;
-- dữ liệu tồn trong bảng sẽ mất (không ảnh hưởng bảng khác).

BEGIN;

DROP TABLE IF EXISTS dichvutonngay;

COMMIT;
