-- Hoàn tác 005 — bỏ thứ tự ảnh phòng và ràng buộc một ảnh chính.
DROP INDEX IF EXISTS ux_hinhanhphong_anhchinh;
ALTER TABLE hinhanhphong DROP COLUMN IF EXISTS haphong_sothutu;
