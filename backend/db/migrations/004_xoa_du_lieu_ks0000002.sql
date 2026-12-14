-- ============================================================================
-- Xoá TOÀN BỘ dữ liệu của khách sạn KS0000002 ("VinHolidays Fiesta Phú Quốc")
-- ----------------------------------------------------------------------------
-- Phạm vi: tài khoản khách sạn + địa chỉ riêng, khu/tầng/phòng, bảng giá,
--          tiện nghi + ảnh, danh mục phòng/dịch vụ, khung giờ, lịch sử duyệt,
--          kiến nghị, thông báo, khuyến mãi, phụ phí, ngân hàng, theo dõi.
-- Dữ liệu toàn cục (tỉnh/xã, ngành dịch vụ, loại phòng, tiện nghi, sàn,
--          phí chiết khấu sàn, trạng thái…) KHÔNG bị đụng tới.
-- Cảnh báo: xoá vĩnh viễn, không có script khôi phục.
-- Chạy một lần, toàn bộ nằm trong một transaction: lỗi giữa đường -> rollback.
-- ============================================================================

BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM khachsan WHERE ks_ma = 'KS0000002') THEN
    RAISE NOTICE 'KS0000002 không tồn tại — không có gì để xoá.';
  END IF;
END $$;

-- Danh sách id thuộc đúng khách sạn, xác định một lần để tránh xoá nhầm.
CREATE TEMP TABLE _ks02_khu ON COMMIT DROP AS
  SELECT khu_ma FROM khu WHERE ks_ma = 'KS0000002';

CREATE TEMP TABLE _ks02_tang ON COMMIT DROP AS
  SELECT t.tang_stt
    FROM tang t
    JOIN _ks02_khu k ON k.khu_ma = t.khu_ma;

CREATE TEMP TABLE _ks02_phong ON COMMIT DROP AS
  SELECT p.phong_ma
    FROM phong p
    JOIN _ks02_tang t ON t.tang_stt = p.tang_stt;

CREATE TEMP TABLE _ks02_sanh ON COMMIT DROP AS
  SELECT s.sanh_ma
    FROM sanh s
    JOIN _ks02_tang t ON t.tang_stt = s.tang_stt;

-- Dịch vụ khách sạn không có cột ks_ma, được nối với khu qua dichvuks_khu.
CREATE TEMP TABLE _ks02_dvks ON COMMIT DROP AS
  SELECT DISTINCT dk.dvks_ma
    FROM dichvuks_khu dk
    JOIN _ks02_khu k ON k.khu_ma = dk.khu_ma;

CREATE TEMP TABLE _ks02_hdks ON COMMIT DROP AS
  SELECT hdks_ma FROM hoadonkhachsan WHERE ks_ma = 'KS0000002';

CREATE TEMP TABLE _ks02_dc ON COMMIT DROP AS
  SELECT dc_ma FROM khachsan WHERE ks_ma = 'KS0000002';

-- 1. Hoá đơn khách sạn ------------------------------------------------------
--    yeucauxulysuco_ks chặn xoá hoá đơn (RESTRICT) nên xử lý sự cố trước.
DELETE FROM hoantien_ks
 WHERE ycxlsc_ks_ma IN (
   SELECT y.ycxlsc_ks_ma
     FROM yeucauxulysuco_ks y
     JOIN _ks02_hdks h ON h.hdks_ma = y.hdks_ma
 );

DELETE FROM minhchungsuco_ks
 WHERE ycxlsc_ks_ma IN (
   SELECT y.ycxlsc_ks_ma
     FROM yeucauxulysuco_ks y
     JOIN _ks02_hdks h ON h.hdks_ma = y.hdks_ma
 );

DELETE FROM yeucauxulysuco_ks
 WHERE hdks_ma IN (SELECT hdks_ma FROM _ks02_hdks);

-- Xoá hoá đơn: CASCADE sang chitiethd_phong/dvks/sanh, danhgia*, phuphi_hdks,
-- chitiettrangthai_hdks.
DELETE FROM hoadonkhachsan
 WHERE hdks_ma IN (SELECT hdks_ma FROM _ks02_hdks);

-- 2. Kiến nghị ---------------------------------------------------------------
DELETE FROM kiennghi_traodoi
 WHERE ks_ma = 'KS0000002'
    OR kn_ma IN (SELECT kn_ma FROM kiennghi WHERE ks_ma = 'KS0000002');

DELETE FROM kiennghi WHERE ks_ma = 'KS0000002';

-- 3. Thông báo ---------------------------------------------------------------
DELETE FROM thongbao_admin_ks WHERE ks_ma = 'KS0000002';
DELETE FROM thongbao_ks WHERE ks_ma = 'KS0000002';

-- 4. Dịch vụ khách sạn (nối qua khu) ----------------------------------------
DELETE FROM dichvuks
 WHERE dvks_ma IN (SELECT dvks_ma FROM _ks02_dvks);

-- 5. Sảnh --------------------------------------------------------------------
DELETE FROM sanh
 WHERE sanh_ma IN (SELECT sanh_ma FROM _ks02_sanh);

-- 6. Phòng -------------------------------------------------------------------
--    CASCADE: chi_tiet_tt_duyet_phong, chi_tiet_tt_phong, gia_phong,
--    hinhanhphong, tiennghi_phong, danhgiaphong.
DELETE FROM phong
 WHERE phong_ma IN (SELECT phong_ma FROM _ks02_phong);

-- 7. Khung giờ (sau khi phòng + giá đã xoá vì có RESTRICT) -------------------
DELETE FROM phong_khung_gio WHERE ks_ma = 'KS0000002';

-- 8. Tầng, khu ---------------------------------------------------------------
DELETE FROM tang WHERE tang_stt IN (SELECT tang_stt FROM _ks02_tang);
DELETE FROM khu WHERE khu_ma IN (SELECT khu_ma FROM _ks02_khu);

-- 9. Danh mục, ảnh, khuyến mãi, phụ phí, ngân hàng, theo dõi ----------------
DELETE FROM danhmucphong WHERE ks_ma = 'KS0000002';       -- dmp_hinhanh CASCADE
DELETE FROM danhmucdichvuks WHERE ks_ma = 'KS0000002';
DELETE FROM hinhanhkhachsan WHERE ks_ma = 'KS0000002';
DELETE FROM magiamgiakhachsan WHERE ks_ma = 'KS0000002';   -- chitietkhomgg CASCADE
DELETE FROM phuphihuydonks WHERE ks_ma = 'KS0000002';
DELETE FROM thongtinnhantien_khachsan WHERE ks_ma = 'KS0000002';
DELETE FROM khachhang_theodoi_khachsan WHERE ks_ma = 'KS0000002';

-- 10. Tài khoản khách sạn ----------------------------------------------------
DELETE FROM khachsan WHERE ks_ma = 'KS0000002';

-- 11. Địa chỉ riêng (chỉ xoá khi không còn ai dùng) --------------------------
DELETE FROM dia_chi
 WHERE dc_ma IN (SELECT dc_ma FROM _ks02_dc)
   AND NOT EXISTS (SELECT 1 FROM khachsan  WHERE dc_ma = dia_chi.dc_ma)
   AND NOT EXISTS (SELECT 1 FROM khudulich WHERE dc_ma = dia_chi.dc_ma)
   AND NOT EXISTS (SELECT 1 FROM nhahang   WHERE dc_ma = dia_chi.dc_ma)
   AND NOT EXISTS (SELECT 1 FROM khachhang WHERE dc_ma = dia_chi.dc_ma);

COMMIT;

-- ============================================================================
-- KIỂM TRA SAU KHI CHẠY: tất cả phải bằng 0
-- ============================================================================
SELECT 'khachsan' AS bang, COUNT(*)::int AS con_lai FROM khachsan WHERE ks_ma = 'KS0000002'
UNION ALL
SELECT 'khu', COUNT(*)::int FROM khu WHERE ks_ma = 'KS0000002'
UNION ALL
SELECT 'tang', COUNT(*)::int
  FROM tang t JOIN khu k ON k.khu_ma = t.khu_ma WHERE k.ks_ma = 'KS0000002'
UNION ALL
SELECT 'phong', COUNT(*)::int
  FROM phong p JOIN tang t ON t.tang_stt = p.tang_stt
  JOIN khu k ON k.khu_ma = t.khu_ma WHERE k.ks_ma = 'KS0000002'
UNION ALL
SELECT 'phong_khung_gio', COUNT(*)::int FROM phong_khung_gio WHERE ks_ma = 'KS0000002'
UNION ALL
SELECT 'danhmucphong', COUNT(*)::int FROM danhmucphong WHERE ks_ma = 'KS0000002'
UNION ALL
SELECT 'hinhanhkhachsan', COUNT(*)::int FROM hinhanhkhachsan WHERE ks_ma = 'KS0000002'
UNION ALL
SELECT 'hoadonkhachsan', COUNT(*)::int FROM hoadonkhachsan WHERE ks_ma = 'KS0000002'
UNION ALL
SELECT 'kiennghi', COUNT(*)::int FROM kiennghi WHERE ks_ma = 'KS0000002'
UNION ALL
SELECT 'thongbao_ks', COUNT(*)::int FROM thongbao_ks WHERE ks_ma = 'KS0000002'
UNION ALL
SELECT 'dia_chi', COUNT(*)::int FROM dia_chi WHERE dc_ma = 'DC0000001';
