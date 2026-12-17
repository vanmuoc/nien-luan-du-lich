-- 031_xoa_du_lieu_phong_dichvu_danhgia_hoadon.sql
-- Dọn sạch TOÀN BỘ dữ liệu phòng, dịch vụ khách sạn, đánh giá và hoá đơn phòng/dịch vụ
-- trên CSDL DEV để test lại từ đầu.
--
-- ⚠️ CHỈ DÙNG CHO CSDL DEV. AI **không** chạy file này (DB-RO-07); người dùng tự chạy.
-- Xoá cứng, không hoàn tác được — sao lưu CSDL trước khi chạy.
--
-- Hiện trạng đọc ngày 17/12/2026 (trước khi chạy):
--   phong 15 (KS0000001: 5, KS00000002: 10) · gia_phong 44 · hinhanhphong 25
--   tiennghi_phong 65 · chi_tiet_tt_duyet_phong 34 · chi_tiet_tt_phong 0
--   phong_khung_gio 6 · phong_ton_ngay 10 (2 dòng ptn_daban <> 0) · phong_da_dat 12
--   dichvuks 2 · gia_dich_vu 2 · dichvuks_hinhanh 3 · dichvuks_khu 2 · dichvutonngay 1
--   hoadonkhachsan 12 (đều của KS0000001) · chitiethd_phong 12 · chitiethd_dvks 11
--   chitiethd_sanh/bf/douong/mon 0 · thanhtoan_hdks 12 · phuphi_hdks 0
--   chitiettrangthai_hdks 12 · thanhtoan_phisan 3 · webhook_sepay_log 8
--   danhgiaphong 4 · danhgiadichvuks 4 · danhgiakhachsan 0 · ảnh đánh giá 0
--   yeucauxulysuco_ks 0 (FK RESTRICT — nếu có dòng sẽ chặn xoá hoá đơn)
--
-- Thứ tự xoá bắt buộc vì các FK RESTRICT:
--   chitiethd_phong → phong, phong_khung_gio (RESTRICT)
--   chitiethd_dvks  → dichvuks (RESTRICT)
--   gia_phong / chi_tiet_tt_phong → phong_khung_gio (RESTRICT)
--   hoadonkhachsan  → yeucauxulysuco_ks (RESTRICT)
--
-- KHÔNG đụng tới dữ liệu nền: khachsan, khachhang, khu, tang, sanh, danh mục
-- (danhmucphong, danhmucdichvuks, loaiphong, loaidichvuks, tien_nghi, nganhdichvu),
-- tài khoản, ngân hàng, loại đánh giá… (giữ nguyên).
--
-- Lệnh chạy (người dùng, từ thư mục gốc repo):
--   psql -h localhost -p 5432 -U postgres -d ThuongMaiDienTuDuLich -f backend/db/migrations/031_xoa_du_lieu_phong_dichvu_danhgia_hoadon.sql
--
-- Hoặc từ thư mục backend:
--   psql -h localhost -p 5432 -U postgres -d ThuongMaiDienTuDuLich -f db/migrations/031_xoa_du_lieu_phong_dichvu_danhgia_hoadon.sql

BEGIN;

-- 0. Chặn sớm nếu bảng có FK RESTRICT tới hoá đơn còn dòng:
--    khi đó xoá hoá đơn sẽ lỗi giữa transaction.
DO $$
DECLARE so_dong int;
BEGIN
  SELECT COUNT(*) INTO so_dong FROM yeucauxulysuco_ks;
  IF so_dong > 0 THEN
    RAISE EXCEPTION 'Còn % dòng yeucauxulysuco_ks (FK RESTRICT tới hoadonkhachsan) — xử lý các dòng này trước khi xoá hoá đơn', so_dong;
  END IF;
END $$;

-- 1. Tồn theo ngày: chỉ sinh ra do đơn/giữ chỗ ⇒ xoá hết.
--    ("Thiếu dòng = còn đủ trần" — xem shared/utils/tonDichVu.js)
DELETE FROM dichvutonngay;
DELETE FROM phong_ton_ngay;

-- 2. Nhật ký webhook SePay của các lần test.
--    Muốn giữ log để đối chiếu thì comment dòng này lại.
DELETE FROM webhook_sepay_log;

-- 3. Dữ liệu con của hoá đơn khách sạn.
--    Các bảng này đều ON DELETE CASCADE từ hoadonkhachsan, ghi rõ thứ tự để dễ đọc
--    và để không phụ thuộc cascade khi xoá phòng/dịch vụ ở bước sau.
DELETE FROM thanhtoan_hdks;
DELETE FROM chitiethd_bf;
DELETE FROM chitiethd_douong;
DELETE FROM chitiethd_mon;
DELETE FROM chitiethd_sanh;
DELETE FROM chitiethd_dvks;
DELETE FROM chitiethd_phong;
DELETE FROM phuphi_hdks;
DELETE FROM chitiettrangthai_hdks;
DELETE FROM danhgiasanh;
DELETE FROM danhgiaphong;
DELETE FROM danhgiadichvuks;
DELETE FROM danhgiakhachsan;
DELETE FROM phong_da_dat;
-- hinhanhdanhgiadichvuks / hinhanhdanhgiakhachsan / hinhanhdanhgiaphong CASCADE theo bảng đánh giá.

-- 4. Hoá đơn.
DELETE FROM hoadonkhachsan;

-- 5. Phiếu phí sàn (sau bước 4 để không còn hoá đơn trỏ `hdks_ttps_ma`).
DELETE FROM thanhtoan_phisan;

-- 6. Phòng + toàn bộ dữ liệu con.
--    gia_phong và chi_tiet_tt_phong phải xoá trước phong_khung_gio (FK RESTRICT).
DELETE FROM gia_phong;
DELETE FROM chi_tiet_tt_phong;
DELETE FROM chi_tiet_tt_duyet_phong;
DELETE FROM hinhanhphong;
DELETE FROM tiennghi_phong;
DELETE FROM phong_khung_gio;
DELETE FROM phong;

-- 7. Dịch vụ khách sạn + toàn bộ dữ liệu con.
DELETE FROM gia_dich_vu;
DELETE FROM dichvuks_hinhanh;
DELETE FROM dichvuks_khu;
DELETE FROM dichvuks;

COMMIT;

-- ============================================================================
-- KIỂM SAU KHI CHẠY — tất cả phải trả 0
-- ============================================================================
SELECT 'phong' AS bang, COUNT(*)::int AS con_lai FROM phong
UNION ALL SELECT 'gia_phong', COUNT(*)::int FROM gia_phong
UNION ALL SELECT 'hinhanhphong', COUNT(*)::int FROM hinhanhphong
UNION ALL SELECT 'tiennghi_phong', COUNT(*)::int FROM tiennghi_phong
UNION ALL SELECT 'chi_tiet_tt_duyet_phong', COUNT(*)::int FROM chi_tiet_tt_duyet_phong
UNION ALL SELECT 'phong_khung_gio', COUNT(*)::int FROM phong_khung_gio
UNION ALL SELECT 'phong_ton_ngay', COUNT(*)::int FROM phong_ton_ngay
UNION ALL SELECT 'phong_da_dat', COUNT(*)::int FROM phong_da_dat
UNION ALL SELECT 'dichvuks', COUNT(*)::int FROM dichvuks
UNION ALL SELECT 'gia_dich_vu', COUNT(*)::int FROM gia_dich_vu
UNION ALL SELECT 'dichvuks_hinhanh', COUNT(*)::int FROM dichvuks_hinhanh
UNION ALL SELECT 'dichvuks_khu', COUNT(*)::int FROM dichvuks_khu
UNION ALL SELECT 'dichvutonngay', COUNT(*)::int FROM dichvutonngay
UNION ALL SELECT 'danhgiaphong', COUNT(*)::int FROM danhgiaphong
UNION ALL SELECT 'danhgiadichvuks', COUNT(*)::int FROM danhgiadichvuks
UNION ALL SELECT 'danhgiakhachsan', COUNT(*)::int FROM danhgiakhachsan
UNION ALL SELECT 'hoadonkhachsan', COUNT(*)::int FROM hoadonkhachsan
UNION ALL SELECT 'chitiethd_phong', COUNT(*)::int FROM chitiethd_phong
UNION ALL SELECT 'chitiethd_dvks', COUNT(*)::int FROM chitiethd_dvks
UNION ALL SELECT 'thanhtoan_hdks', COUNT(*)::int FROM thanhtoan_hdks
UNION ALL SELECT 'chitiettrangthai_hdks', COUNT(*)::int FROM chitiettrangthai_hdks
UNION ALL SELECT 'phuphi_hdks', COUNT(*)::int FROM phuphi_hdks
UNION ALL SELECT 'thanhtoan_phisan', COUNT(*)::int FROM thanhtoan_phisan
UNION ALL SELECT 'webhook_sepay_log', COUNT(*)::int FROM webhook_sepay_log
ORDER BY 1;

-- Kiểm dữ liệu nền còn nguyên (số phải bằng trước khi chạy):
--   SELECT COUNT(*) FROM khachsan;        -- 2
--   SELECT COUNT(*) FROM khachhang;       -- không đổi
--   SELECT COUNT(*) FROM khu;             -- không đổi
--   SELECT COUNT(*) FROM tang;            -- không đổi
--   SELECT COUNT(*) FROM danhmucphong;    -- không đổi
--   SELECT COUNT(*) FROM danhmucdichvuks; -- không đổi
--   SELECT COUNT(*) FROM tien_nghi;       -- không đổi
