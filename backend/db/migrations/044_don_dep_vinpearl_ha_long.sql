-- 044_don_dep_vinpearl_ha_long.sql
--
-- Mục đích: xoá toàn bộ dữ liệu seed của khách sạn KS00000003
--           "Vinpearl Resort & Spa Hạ Long" (nạp bởi 043_du_lieu_vinpearl_ha_long.sql
--           hoặc bởi db/seed/seedVinpearlHaLong.js).
-- Chỉ DML, không có DDL. Chạy khi muốn dọn sạch dữ liệu test.
--
-- Thứ tự xoá theo ràng buộc khoá ngoại:
--   chitiethd_phong (RESTRICT) → phong (CASCADE các bảng con) → tầng/khu/danh mục
--   → khung giờ/ảnh khách sạn → khách sạn → địa chỉ.

BEGIN;

-- 1. Dữ liệu đặt phòng/hoá đơn liên quan (khách sạn mới nên thường rỗng).
DELETE FROM phong_da_dat
 WHERE phong_ma IN (
   SELECT p.phong_ma FROM phong p
     JOIN tang t ON t.tang_stt = p.tang_stt
     JOIN khu k ON k.khu_ma = t.khu_ma
    WHERE k.ks_ma = 'KS00000003'
 );

DELETE FROM phong_ton_ngay
 WHERE phong_ma IN (
   SELECT p.phong_ma FROM phong p
     JOIN tang t ON t.tang_stt = p.tang_stt
     JOIN khu k ON k.khu_ma = t.khu_ma
    WHERE k.ks_ma = 'KS00000003'
 );

DELETE FROM chitiethd_phong
 WHERE phong_ma IN (
   SELECT p.phong_ma FROM phong p
     JOIN tang t ON t.tang_stt = p.tang_stt
     JOIN khu k ON k.khu_ma = t.khu_ma
    WHERE k.ks_ma = 'KS00000003'
 );

-- 2. Phòng (hinhanhphong, tiennghi_phong, gia_phong, chi_tiet_tt_duyet_phong,
--    danhgiaphong, chi_tiet_tt_phong tự xoá theo ON DELETE CASCADE).
DELETE FROM phong
 WHERE phong_ma IN (
   SELECT p.phong_ma FROM phong p
     JOIN tang t ON t.tang_stt = p.tang_stt
     JOIN khu k ON k.khu_ma = t.khu_ma
    WHERE k.ks_ma = 'KS00000003'
 );

-- 3. Sảnh (nếu có), tầng, khu, danh mục phòng, khung giờ, ảnh khách sạn.
DELETE FROM sanh
 WHERE tang_stt IN (
   SELECT t.tang_stt FROM tang t
     JOIN khu k ON k.khu_ma = t.khu_ma
    WHERE k.ks_ma = 'KS00000003'
 );

DELETE FROM dichvuks_khu
 WHERE khu_ma IN (SELECT khu_ma FROM khu WHERE ks_ma = 'KS00000003');

DELETE FROM tang
 WHERE khu_ma IN (SELECT khu_ma FROM khu WHERE ks_ma = 'KS00000003');

DELETE FROM khu WHERE ks_ma = 'KS00000003';

DELETE FROM danhmucphong WHERE ks_ma = 'KS00000003';

DELETE FROM phong_khung_gio WHERE ks_ma = 'KS00000003';

DELETE FROM hinhanhkhachsan WHERE ks_ma = 'KS00000003';

-- 4. Khách sạn và địa chỉ đi kèm (chỉ xoá địa chỉ không còn khách sạn nào dùng).
DELETE FROM khachsan WHERE ks_ma = 'KS00000003';

DELETE FROM dia_chi dc
 WHERE dc.dc_mota = 'Vinpearl Resort & Spa Hạ Long'
   AND NOT EXISTS (SELECT 1 FROM khachsan k WHERE k.dc_ma = dc.dc_ma);

COMMIT;
