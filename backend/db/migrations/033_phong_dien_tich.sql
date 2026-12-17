-- 033: diện tích phòng (m²) — UC-KS-PHONG-03 §4
-- Cho phép NULL để dữ liệu cũ vẫn hợp lệ; `numeric(5,1)` giới hạn 1 chữ số thập phân
-- và tối đa 9999.9 (khớp validate 1..9999.9 ở `phongValidator.readDienTich`).
ALTER TABLE phong
  ADD COLUMN IF NOT EXISTS phong_dientich numeric(5,1);

ALTER TABLE phong
  ADD CONSTRAINT chk_phong_dientich
  CHECK (phong_dientich IS NULL OR (phong_dientich >= 1 AND phong_dientich <= 9999.9));

COMMENT ON COLUMN phong.phong_dientich IS 'Diện tích phòng (m²); NULL = chưa khai báo';
