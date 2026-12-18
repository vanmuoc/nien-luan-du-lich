-- 041_don_dep_don_tam_het_han.sql
-- MỤC ĐÍCH (chỉ DML — KHÔNG đổi cấu trúc): dọn 4 **đơn tạm** cũ còn sót lại từ luồng giữ chỗ
-- 15 phút trước đây. Đây là dữ liệu rác của quá trình kiểm thử ngày 17/12/2026 (khách
-- "Luu Van Muoc"), **không** phải đơn thật:
--
--   HD00000001 · KS00000002 · 706.200 đ
--   HD00000002 · KS00000002 · 353.100 đ
--   HD00000007 · KS0000001  · 2.270.400 đ
--   HD00000008 · KS00000002 · 353.100 đ
--
-- Trạng thái hiện tại (đã kiểm bằng SELECT ngày 18/12/2026):
--   - `hdks_trangthai_tt = 'CHUA_THANH_TOAN'` nhưng trạng thái **mới nhất** là `TTD02` (đã huỷ);
--   - `thanhtoan_hdks` của cả 4 đơn đều `HUY`, `tt_ma_giaodich = NULL` (chưa từng có tiền về);
--   - `phong_da_dat` = 0 dòng (tồn phòng đã hoàn), `danhgia*` = 0, `yeucauxulysuco_ks` = 0.
--
-- ⚠️ BẮT BUỘC chạy **sau** `040_lan_thanh_toan.sql`: nhờ backfill của `040`, mã
-- `TT00000001/02/07/08` vẫn nằm trong sổ `lan_thanh_toan` sau khi xoá đơn, nên **không** bị
-- cấp lại cho đơn mới (nếu xoá trước, mã TT sẽ bị tái sử dụng — `TT-01`).
--
-- Xoá đơn kéo theo (FK `ON DELETE CASCADE`): `chitiethd_phong`, `chitiethd_dvks`,
-- `chitiettrangthai_hdks`, `thanhtoan_hdks`, `phong_da_dat`, `phuphi_hdks`.
-- Không bảng nào khác bị ảnh hưởng (`phong_ton_ngay` đã hoàn từ lúc huỷ).
--
-- Chạy: psql -d ThuongMaiDienTuDuLich -f backend/db/migrations/041_don_dep_don_tam_het_han.sql

BEGIN;

-- Chốt an toàn: chỉ xoá đúng 4 mã này và chỉ khi vẫn là đơn tạm chưa thu tiền.
DELETE FROM hoadonkhachsan
 WHERE hdks_ma IN ('HD00000001', 'HD00000002', 'HD00000007', 'HD00000008')
   AND hdks_trangthai_tt = 'CHUA_THANH_TOAN';

COMMIT;

-- ============================================================
-- KIỂM SAU KHI CHẠY
-- ============================================================
-- 1) Không còn đơn tạm nào:
--    SELECT count(*) FROM hoadonkhachsan WHERE hdks_trangthai_tt = 'CHUA_THANH_TOAN';  -- 0
-- 2) Không còn dòng giao dịch QR của 4 đơn đó (đã CASCADE):
--    SELECT count(*) FROM thanhtoan_hdks
--     WHERE hdks_ma IN ('HD00000001','HD00000002','HD00000007','HD00000008');            -- 0
-- 3) Mã TT vẫn còn trong sổ (KHÔNG bị mất):
--    SELECT ltt_ma, ltt_trangthai, hdks_ma FROM lan_thanh_toan
--     WHERE ltt_ma IN ('TT00000001','TT00000002','TT00000007','TT00000008')
--     ORDER BY 1;                                                                        -- 4 dòng
-- 4) Mã kế tiếp vẫn là TT00000009 (không tái sử dụng):
--    SELECT COALESCE(MAX(SUBSTRING(ltt_ma FROM '\d+$')::int), 0) + 1 AS ma_ke_tiep
--      FROM lan_thanh_toan;                                                              -- 9
