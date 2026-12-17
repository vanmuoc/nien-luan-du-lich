-- Hoàn tác 033: bỏ cột diện tích phòng.
ALTER TABLE phong DROP CONSTRAINT IF EXISTS chk_phong_dientich;
ALTER TABLE phong DROP COLUMN IF EXISTS phong_dientich;
