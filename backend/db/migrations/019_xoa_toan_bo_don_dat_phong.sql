-- 019_xoa_toan_bo_don_dat_phong.sql
-- Dọn sạch **toàn bộ** đơn đặt phòng + phiếu phí sàn trên CSDL DEV để test lại từ đầu.
--
-- ⚠️ CHỈ DÙNG CHO CSDL DEV. AI **không** chạy file này (DB-RO-01..07); người dùng tự chạy.
-- Không chạy trên dữ liệu thật: lệnh xoá cứng, không hoàn tác được.
--
-- Hiện trạng đọc ngày 16/12/2026 (trước khi chạy):
--   hoadonkhachsan        11 đơn  (KS00000002: 9 — 3 đã trả, KS0000001: 2 — đã trả)
--   thanhtoan_hdks        10 giao dịch QR (đều thuộc 10/11 đơn trên)
--   chitiethd_phong       11 dòng
--   chitiethd_dvks         1 dòng (HD00000010 / DVS0000002)
--   chitiettrangthai_hdks 17 dòng (11 đơn)
--   phuphi_hdks            0 dòng
--   thanhtoan_phisan       2 phiếu: PT00000001 (KS00000002, 289.900đ)
--                                    PT00000002 (KS0000001,  10.000đ) — đều CHUA_THANH_TOAN
--   webhook_sepay_log     28 dòng, tất cả trong ngày 16/12/2026 (dữ liệu test webhook)
--   yeucauxulysuco_ks      0 dòng (FK RESTRICT — nếu có dòng sẽ chặn xoá đơn)
--
-- Vì xoá **tất cả** đơn nên không cần hoàn tồn theo từng đơn: sau khi xoá không còn đơn nào
-- giữ chỗ ⇒ `phong_ton_ngay.ptn_daban` về 0 và `dichvutonngay` (chỉ sinh ra do đơn) xoá hết
-- ("thiếu dòng = còn đủ trần" — xem `shared/utils/tonDichVu.js`).
--
-- Không đụng tới: khachhang, khachsan, phong, gia_phong, dichvuks, magiamgia,
-- thongtinnhantien_khachsan, taikhoan… (giữ nguyên dữ liệu nền).
--
-- Lệnh chạy (người dùng, từ thư mục gốc repo):
--   psql -h localhost -p 5432 -U postgres -d ThuongMaiDienTuDuLich -f backend/db/migrations/019_xoa_toan_bo_don_dat_phong.sql

BEGIN;

-- 0. Chặn sớm nếu bảng có FK RESTRICT còn dòng: khi đó xoá đơn sẽ lỗi giữa transaction.
DO $$
DECLARE so_dong int;
BEGIN
  SELECT COUNT(*) INTO so_dong FROM yeucauxulysuco_ks;
  IF so_dong > 0 THEN
    RAISE EXCEPTION 'Còn % dòng yeucauxulysuco_ks (FK RESTRICT tới hoadonkhachsan) — xử lý các dòng này trước khi xoá đơn', so_dong;
  END IF;
END $$;

-- 1. Hoàn tồn phòng: không còn đơn nào ⇒ số đã bán về 0.
UPDATE phong_ton_ngay
   SET ptn_daban = 0,
       ptn_capnhat = now()
 WHERE ptn_daban <> 0;

-- 2. Tồn dịch vụ theo ngày: bảng chỉ được ghi khi có đơn ⇒ xoá hết.
DELETE FROM dichvutonngay;

-- 3. Xoá dữ liệu con của đơn (các bảng này đều ON DELETE CASCADE, ghi rõ để dễ đọc).
DELETE FROM thanhtoan_hdks;
DELETE FROM chitiethd_sanh;
DELETE FROM chitiethd_dvks;
DELETE FROM chitiethd_phong;
DELETE FROM phuphi_hdks;
DELETE FROM chitiettrangthai_hdks;

-- 4. Nhật ký webhook SePay của các lần test (28 dòng, toàn bộ trong 16/12/2026).
--    Muốn giữ log để đối chiếu thì comment 6 dòng này lại.
DELETE FROM webhook_sepay_log;

-- 5. Xoá đơn.
DELETE FROM hoadonkhachsan;

-- 6. Xoá phiếu phí sàn (sau bước 5 để không còn đơn trỏ `hdks_ttps_ma`).
DELETE FROM thanhtoan_phisan;

COMMIT;

-- Kiểm sau khi chạy — tất cả phải trả 0 / rỗng:
--   SELECT COUNT(*) FROM hoadonkhachsan;                 -- 0
--   SELECT COUNT(*) FROM thanhtoan_hdks;                 -- 0
--   SELECT COUNT(*) FROM chitiethd_phong;                -- 0
--   SELECT COUNT(*) FROM chitiethd_dvks;                 -- 0
--   SELECT COUNT(*) FROM chitiethd_sanh;                 -- 0
--   SELECT COUNT(*) FROM phuphi_hdks;                    -- 0
--   SELECT COUNT(*) FROM chitiettrangthai_hdks;          -- 0
--   SELECT COUNT(*) FROM thanhtoan_phisan;               -- 0
--   SELECT COUNT(*) FROM webhook_sepay_log;              -- 0 (nếu giữ log thì bỏ qua câu này)
--   SELECT COUNT(*) FROM phong_ton_ngay WHERE ptn_daban <> 0;   -- 0
--   SELECT COUNT(*) FROM dichvutonngay;                  -- 0
--
-- Kiểm dữ liệu nền còn nguyên:
--   SELECT COUNT(*) FROM khachsan;      -- không đổi
--   SELECT COUNT(*) FROM khachhang;     -- không đổi
--   SELECT COUNT(*) FROM phong;         -- không đổi
--   SELECT COUNT(*) FROM gia_phong;     -- không đổi
