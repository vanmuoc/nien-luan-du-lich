-- 018_phi_san_han_tra.sql
-- Đổi luật thu phí sàn: khách sạn có **15 ngày** kể từ lúc khách thanh toán xong đơn để
-- trả phí sàn của đơn đó; mỗi khách sạn tối đa **một phiếu mở** (không còn kỳ tháng).
-- UC-ADM-PHISAN-01, UC-KS-PHISAN-01, PHISAN-01..11.
--
-- Chạy SAU 017 (017 đã tạo bảng `thanhtoan_phisan` + `hoadonkhachsan.hdks_ttps_ma`).
-- ⚠️ AI chỉ soạn file, người dùng tự chạy (DB-RO-01..07). Chạy trong transaction; các
-- bước kiểm tra tồn tại nên chạy lại không đổi kết quả.
--
-- Lệnh chạy (người dùng, từ thư mục gốc repo):
--   psql -h localhost -p 5432 -U postgres -d ThuongMaiDienTuDuLich -f backend/db/migrations/018_phi_san_han_tra.sql
-- Gỡ:
--   psql -h localhost -p 5432 -U postgres -d ThuongMaiDienTuDuLich -f backend/db/migrations/018_phi_san_han_tra.down.sql
-- Kiểm tra:
--   psql -h localhost -p 5432 -U postgres -d ThuongMaiDienTuDuLich -c "\d hoadonkhachsan"
--   psql -h localhost -p 5432 -U postgres -d ThuongMaiDienTuDuLich -c "\d thanhtoan_phisan"
--   psql -h localhost -p 5432 -U postgres -d ThuongMaiDienTuDuLich -c "SELECT hdks_ma, hdks_trangthai_tt, hdks_phisan_han FROM hoadonkhachsan WHERE hdks_trangthai_tt='DA_THANH_TOAN' ORDER BY hdks_ma;"

BEGIN;

-- ===== 1. Hạn trả phí sàn trên từng đơn =====
-- Mốc = lúc khách trả tiền (`thanhtoan_hdks.tt_thoidiemtt`); đơn đã thanh toán nhưng
-- không có dòng thanh toán thì lấy ngày lập hóa đơn. +15 ngày dương lịch.
ALTER TABLE hoadonkhachsan
  ADD COLUMN IF NOT EXISTS hdks_phisan_han date;

UPDATE hoadonkhachsan h
   SET hdks_phisan_han = (
         COALESCE(
           (SELECT MIN(t.tt_thoidiemtt)
              FROM thanhtoan_hdks t
             WHERE t.hdks_ma = h.hdks_ma
               AND t.tt_trangthai = 'DA_THANH_TOAN'),
           h.hdks_thoidiemlaphd
         )
       )::date + 15
 WHERE h.hdks_trangthai_tt = 'DA_THANH_TOAN'
   AND h.hdks_phisan_han IS NULL;

-- Quét "đơn đã đến hạn, chưa vào phiếu" là truy vấn nóng của trang phí sàn.
CREATE INDEX IF NOT EXISTS idx_hdks_phisan_han
  ON hoadonkhachsan (hdks_phisan_han)
  WHERE hdks_ttps_ma IS NULL;

-- ===== 2. Phiếu thu: hạn trả + một phiếu mở / khách sạn =====
ALTER TABLE thanhtoan_phisan
  ADD COLUMN IF NOT EXISTS ttps_han date;

-- Kỳ tháng không còn là khoá: phiếu gom mọi đơn chưa trả, không phụ thuộc tháng.
DROP INDEX IF EXISTS uq_ttps_ks_ky;

-- Chống 2 request (sàn quét + khách sạn "Trả ngay") tạo 2 phiếu mở cùng lúc.
CREATE UNIQUE INDEX IF NOT EXISTS uq_ttps_ks_mo
  ON thanhtoan_phisan (ks_ma)
  WHERE ttps_trangthai = 'CHUA_THANH_TOAN';

-- Lọc "Quá hạn / Sắp đến hạn" trên danh sách phiếu.
CREATE INDEX IF NOT EXISTS idx_ttps_han
  ON thanhtoan_phisan (ttps_han)
  WHERE ttps_trangthai = 'CHUA_THANH_TOAN';

COMMIT;
