-- 013_dat_phong.down.sql
-- Hoàn nguyên `013_dat_phong.sql`. Chỉ dùng khi muốn lùi.
--
-- Lưu ý trước khi chạy:
--   - Sẽ LỖI nếu đã có đơn đặt phòng: khôi phục PK cũ `(hdks_ma, phong_ma, kg_ma)` đụng đơn
--     đặt cùng phòng/khung giờ ở 2 ngày khác nhau, và `pttt_ma SET NOT NULL` đụng đơn đang
--     để NULL. Đây là hành vi đúng — muốn lùi phải xoá dữ liệu đơn trước.
--   - Không khôi phục chữ rác "ăđâ" của `trangthaidon.ttd_ma = 'TTD01'` (đó là sửa dữ liệu).
--   - Dữ liệu tồn trong `phong_ton_ngay` sẽ mất.
--
-- Chạy: psql -d ThuongMaiDienTuDuLich -f backend/db/migrations/013_dat_phong.down.sql

BEGIN;

-- 5. Index
DROP INDEX IF EXISTS idx_cttt_hdks_thoidiem;
DROP INDEX IF EXISTS idx_hdks_ks_thoidiem;
DROP INDEX IF EXISTS idx_hdks_kh;
DROP INDEX IF EXISTS idx_phong_ton_ngay_kg_ma;

-- 4. Chi tiết dịch vụ: trả PK cũ rồi bỏ cột
ALTER TABLE chitiethd_dvks DROP CONSTRAINT IF EXISTS chitiethd_dvks_pkey;
ALTER TABLE chitiethd_dvks
  ADD CONSTRAINT chitiethd_dvks_pkey PRIMARY KEY (hdks_ma, dvks_ma);
ALTER TABLE chitiethd_dvks
  DROP COLUMN IF EXISTS cthd_dvks_giathue,
  DROP COLUMN IF EXISTS cthd_dvks_dongia,
  DROP COLUMN IF EXISTS cthd_dvks_ngay;

-- 3. Chi tiết phòng: trả PK cũ rồi bỏ cột
ALTER TABLE chitiethd_phong DROP CONSTRAINT IF EXISTS chitiethd_phong_pkey;
ALTER TABLE chitiethd_phong
  ADD CONSTRAINT chitiethd_phong_pkey PRIMARY KEY (hdks_ma, phong_ma, kg_ma);
ALTER TABLE chitiethd_phong DROP CONSTRAINT IF EXISTS chk_cthd_phong_soluong;
ALTER TABLE chitiethd_phong
  DROP COLUMN IF EXISTS cthd_phong_giathue,
  DROP COLUMN IF EXISTS cthd_phong_dongia,
  DROP COLUMN IF EXISTS cthd_phong_soluong,
  DROP COLUMN IF EXISTS cthd_phong_ngay;

-- 2. Hoá đơn: trả ràng buộc cũ rồi bỏ cột
ALTER TABLE hoadonkhachsan ALTER COLUMN hdks_thoidiemlaphd DROP NOT NULL;
ALTER TABLE hoadonkhachsan ALTER COLUMN hdks_thoidiemlaphd DROP DEFAULT;
ALTER TABLE hoadonkhachsan ALTER COLUMN pttt_ma SET NOT NULL;
ALTER TABLE hoadonkhachsan
  DROP COLUMN IF EXISTS hdks_tongtienphong,
  DROP COLUMN IF EXISTS hdks_email,
  DROP COLUMN IF EXISTS hdks_sdt,
  DROP COLUMN IF EXISTS hdks_tenkhach,
  DROP COLUMN IF EXISTS kh_ma;

-- 1. Bảng tồn phòng
DROP TABLE IF EXISTS phong_ton_ngay;

COMMIT;
