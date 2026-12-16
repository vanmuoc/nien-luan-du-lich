-- 014_xoa_don_test_dat_phong.sql
-- Dọn dữ liệu kiểm thử của UC-KH-DATPHONG-03 trước khi bật thanh toán QR.
--
-- ⚠️ CHỈ DÙNG CHO CSDL DEV. File này **xoá toàn bộ** đơn đặt phòng (kèm chi tiết và
-- lịch sử trạng thái) để đưa bảng về 0 dòng trước khi thử nghiệm webhook SePay.
-- Người dùng đã chạy tay ngày 16/12/2026 (đã xác minh: `hoadonkhachsan` = 0 dòng).
-- KHÔNG chạy trên dữ liệu thật, không chạy lại sau khi đã có đơn thật.
--
-- Tồn kho theo ngày được đưa về 0 bằng tay cho đúng các dòng đã bị trừ khi test:
--   phong_ton_ngay   P0000136 / KG00000005 / 2026-12-17 → ptn_daban = 0
--   dichvutonngay    DVS0000002 / 2026-12-17            → dvtn_conlai = 200

BEGIN;

-- Bảng giao dịch QR (migration 015) có thể chưa tồn tại khi chạy 014
DO $$
BEGIN
  IF to_regclass('public.thanhtoan_hdks') IS NOT NULL THEN
    DELETE FROM thanhtoan_hdks;
  END IF;
END $$;

DELETE FROM chitiettrangthai_hdks;
DELETE FROM chitiethd_phong;
DELETE FROM chitiethd_dvks;
DELETE FROM hoadonkhachsan;

COMMIT;

-- Kiểm sau khi chạy (phải trả 0):
--   SELECT count(*) FROM hoadonkhachsan;
