-- ============================================================================
-- 008 — Thêm khung giờ + giá để thử bảng chọn khung giờ (KS00000002)
-- ----------------------------------------------------------------------------
-- Vì sao cần: KS00000002 đang có 1 khung giờ ("Qua đêm" 18:00–06:00) nên bảng giá
--   ở trang chi tiết phòng chỉ có 1 cột, không thử được bảng nhiều cột.
--   Script thêm 3 khung giờ trong ngày + giá mặc định cho 4 phòng công khai để thử:
--     · cột khung giờ xếp tăng dần 08:00 → 12:00 → 16:00 → 18:00 (Qua đêm ở cuối)
--     · chọn nhiều ô / nhiều ngày, "Tạm tính" cộng đúng
--     · ô hôm nay đã qua giờ trả phòng bị khoá, ô chưa có giá bị khoá
--   Giá mới đặt ≥ giá thấp nhất đang có nên "Giá từ" ở danh sách phòng không đổi
--   (P0000136/137: 799.000; P0000139/140: 500.000).
--
-- ⚠ AI KHÔNG chạy file này (DB-RO-01..07) — người dùng tự chạy, rồi báo "đã chạy".
-- Chạy (dùng đúng chuỗi kết nối bạn vẫn dùng):
--   psql -U postgres -d ThuongMaiDienTuDuLich -f backend/db/migrations/008_them_khung_gio_test_ks0000002.sql
-- Kiểm tra: các SELECT ở cuối file (sau COMMIT).
-- Hoàn tác: khối lệnh cuối file (bỏ dấu -- rồi chạy).
-- Chạy lại nhiều lần được: mọi INSERT đều có NOT EXISTS.
-- ============================================================================

BEGIN;

-- 1. Khung giờ ---------------------------------------------------------------
--    Mã sinh tiếp từ mã lớn nhất đang có (KG + 8 chữ số) để không đè mã của
--    khách sạn khác. Cố tình gán mã **lệch thứ tự giờ** (12:00 nhận mã nhỏ nhất)
--    để kiểm luôn việc cột được sắp theo giờ nhận phòng chứ không theo mã.
WITH moi (kg_ten, kg_checkin, kg_checkout, thu_tu) AS (
  VALUES
    ('Buổi chiều', TIME '12:00', TIME '16:00', 1),
    ('Buổi sáng',  TIME '08:00', TIME '12:00', 2),
    ('Buổi tối',   TIME '16:00', TIME '18:00', 3)
), so_hien_tai AS (
  SELECT COALESCE(MAX(SUBSTRING(kg_ma FROM 3)::int), 0) AS mx
    FROM phong_khung_gio
   WHERE kg_ma ~ '^KG[0-9]+$'
)
INSERT INTO phong_khung_gio (kg_ma, kg_ten, kg_checkin, kg_checkout, ks_ma)
SELECT 'KG' || LPAD((so_hien_tai.mx + moi.thu_tu)::text, 8, '0'),
       moi.kg_ten, moi.kg_checkin, moi.kg_checkout, 'KS00000002'
  FROM moi
 CROSS JOIN so_hien_tai
 WHERE NOT EXISTS (
   SELECT 1
     FROM phong_khung_gio k
    WHERE k.ks_ma = 'KS00000002'
      AND k.kg_checkin = moi.kg_checkin
      AND k.kg_checkout = moi.kg_checkout
 );

-- 2. Giá mặc định cho 4 phòng công khai của KS00000002 ------------------------
--    `gp_ten_dot` chép từ dòng giá đang mở của chính phòng đó (không gõ lại
--    chuỗi có dấu "MẶC ĐỊNH" để tránh lệch encoding khi chạy psql).
WITH gia (phong_ma, gio_vao, gp_giathue) AS (
  VALUES
    ('P0000136', TIME '08:00', 799000::numeric),
    ('P0000136', TIME '12:00', 950000::numeric),
    ('P0000136', TIME '16:00', 1150000::numeric),
    ('P0000137', TIME '08:00', 799000::numeric),
    ('P0000137', TIME '12:00', 950000::numeric),
    ('P0000137', TIME '16:00', 1150000::numeric),
    ('P0000139', TIME '08:00', 500000::numeric),
    ('P0000139', TIME '12:00', 650000::numeric),
    ('P0000139', TIME '16:00', 800000::numeric),
    ('P0000140', TIME '08:00', 500000::numeric),
    ('P0000140', TIME '12:00', 650000::numeric),
    ('P0000140', TIME '16:00', 800000::numeric)
)
INSERT INTO gia_phong (gp_thoidiem, gp_giathue, phong_ma, kg_ma,
                       gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc, so_luong)
SELECT CURRENT_DATE,
       gia.gp_giathue,
       gia.phong_ma,
       k.kg_ma,
       (SELECT g.gp_ten_dot
          FROM gia_phong g
         WHERE g.phong_ma = gia.phong_ma
           AND g.gp_ngayketthuc IS NULL
         ORDER BY g.gp_id DESC
         LIMIT 1),
       NULL, NULL, 1
  FROM gia
  JOIN phong_khung_gio k
    ON k.ks_ma = 'KS00000002'
   AND k.kg_checkin = gia.gio_vao
 WHERE NOT EXISTS (
   SELECT 1
     FROM gia_phong g
    WHERE g.phong_ma = gia.phong_ma
      AND g.kg_ma = k.kg_ma
      AND g.gp_ngayketthuc IS NULL
 );

COMMIT;

-- ============================================================================
-- KIỂM TRA SAU KHI CHẠY
-- ============================================================================
-- (1) Phải có 4 khung giờ, xếp tăng dần theo giờ nhận phòng.
SELECT kg_ma, kg_ten, kg_checkin, kg_checkout
  FROM phong_khung_gio
 WHERE ks_ma = 'KS00000002'
 ORDER BY kg_checkin, kg_ma;

-- (2) Mỗi phòng phải có giá cho cả 4 khung giờ (12 dòng mới + 4 dòng cũ = 16).
SELECT p.phong_ma,
       k.kg_checkin,
       k.kg_checkout,
       g.gp_giathue,
       g.gp_ten_dot
  FROM gia_phong g
  JOIN phong_khung_gio k ON k.kg_ma = g.kg_ma
  JOIN phong p ON p.phong_ma = g.phong_ma
 WHERE g.phong_ma IN ('P0000136', 'P0000137', 'P0000139', 'P0000140')
   AND g.gp_ngayketthuc IS NULL
 ORDER BY p.phong_ma, k.kg_checkin;

-- ============================================================================
-- HOÀN TÁC (bỏ dấu -- ở 3 câu dưới rồi chạy riêng khi muốn bỏ dữ liệu thử)
-- ============================================================================
-- DELETE FROM gia_phong
--  WHERE phong_ma IN ('P0000136', 'P0000137', 'P0000139', 'P0000140')
--    AND kg_ma IN (SELECT kg_ma FROM phong_khung_gio
--                   WHERE ks_ma = 'KS00000002'
--                     AND kg_checkin IN (TIME '08:00', TIME '12:00', TIME '16:00'));
-- DELETE FROM phong_khung_gio
--  WHERE ks_ma = 'KS00000002'
--    AND kg_checkin IN (TIME '08:00', TIME '12:00', TIME '16:00');
