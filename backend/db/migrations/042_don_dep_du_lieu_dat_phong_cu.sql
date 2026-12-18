-- 042_don_dep_du_lieu_dat_phong_cu.sql
-- MỤC ĐÍCH: **dọn dẹp dữ liệu kiểm thử** trước khi chạy luồng giữ chỗ 2 phút
-- (docs/YEU_CAU_KY_THUAT.md §7.21 `TT-01..TT-14`, chốt 18/12/2026).
--
-- Bối cảnh: sau migration `040`, CSDL còn 8 đơn cũ (`HD00000001..08`) sinh ra từ luồng
-- giữ chỗ 15 phút — 4 đơn `CHUA_THANH_TOAN` đã quá hạn từ 17/12/2026 và 4 đơn
-- `DA_THANH_TOAN` là dữ liệu seed. Luồng mới **không** còn đơn `CHUA_THANH_TOAN` tồn tại
-- (chưa trả tiền ⇒ không có đơn), nên toàn bộ số này là dữ liệu rác cần xoá sạch.
--
-- Người dùng đã cho phép xoá (18/12/2026): "xóa sạch tất cả dữ liệu đặt phòng cũ".
--
-- Nội dung:
--   1. Xoá **toàn bộ** `hoadonkhachsan` (13 bảng con có FK đều `ON DELETE CASCADE`
--      theo bản đồ đã kiểm; `yeucauxulysuco_ks` là `RESTRICT` nhưng đang 0 dòng tham chiếu).
--   2. Bỏ liên kết đơn của sổ `lan_thanh_toan`: giữ **mã `TT` vĩnh viễn** (`TT-01`), chỉ
--      `hdks_ma = NULL` vì mã `HD` sẽ được cấp lại cho đơn mới (giữ nguyên sẽ trỏ nhầm đơn).
--   3. Trả tồn về 0/đủ trần: `phong_ton_ngay.ptn_daban`, `dichvutonngay.dvtn_conlai`
--      (bảng tồn lưu "số đã bán"/"số còn lại", không tự giảm khi xoá hoá đơn).
--
-- ⚠️ Đây là **DML** (được phép — `DB-RO-02`), nhưng là xoá hàng loạt dữ liệu nghiệp vụ:
-- chỉ chạy trên CSDL dev sau khi người dùng đồng ý. Không có file hoàn tác: dữ liệu bị
-- xoá là dữ liệu kiểm thử, không cần dựng lại.
--
-- Chạy: psql -h localhost -p 5432 -U postgres -d ThuongMaiDienTuDuLich -f backend/db/migrations/042_don_dep_du_lieu_dat_phong_cu.sql

BEGIN;

-- ============================================================
-- 1. Xoá toàn bộ đơn đặt phòng cũ (bảng con tự cascade)
-- ============================================================
DELETE FROM hoadonkhachsan;

-- ============================================================
-- 2. Sổ lần thanh toán: giữ mã TT, bỏ liên kết đơn đã xoá
-- ============================================================
UPDATE lan_thanh_toan
   SET hdks_ma = NULL
 WHERE hdks_ma IS NOT NULL;

-- ============================================================
-- 3. Trả tồn phòng/dịch vụ về mặc định
-- ============================================================
-- Không còn hoá đơn ⇒ không ngày nào còn "đã bán".
UPDATE phong_ton_ngay
   SET ptn_daban = 0,
       ptn_capnhat = now()
 WHERE ptn_daban <> 0;

-- `dichvutonngay` lưu **số còn lại**; trần đọc từ `dichvuks`
-- (`dvtn_conlai = LEAST(dvtn_conlai, cap)` ở tầng đọc — `shared/utils/tonDichVu.js`).
-- Trần 0 là dữ liệu cũ "không giới hạn" ⇒ giữ nguyên, không ép về 0.
UPDATE dichvutonngay t
   SET dvtn_conlai = d.dvks_soluotphucphutoidatrongngay,
       dvtn_capnhat = now()
  FROM dichvuks d
 WHERE d.dvks_ma = t.dvks_ma
   AND d.dvks_soluotphucphutoidatrongngay > 0;

COMMIT;

-- ============================================================
-- KIỂM SAU KHI CHẠY
-- ============================================================
-- 1) Không còn đơn / dòng con:
--    SELECT (SELECT count(*) FROM hoadonkhachsan)      AS don,        -- 0
--           (SELECT count(*) FROM chitiethd_phong)     AS ct_phong,   -- 0
--           (SELECT count(*) FROM chitiethd_dvks)      AS ct_dv,      -- 0
--           (SELECT count(*) FROM phong_da_dat)        AS pdd,        -- 0
--           (SELECT count(*) FROM chitiettrangthai_hdks) AS cttt,     -- 0
--           (SELECT count(*) FROM thanhtoan_hdks)      AS giao_dich;  -- 0
-- 2) Sổ thanh toán còn nguyên mã TT, không còn trỏ đơn:
--    SELECT count(*) AS so_so, count(hdks_ma) AS con_tro_don FROM lan_thanh_toan; -- 8 | 0
-- 3) Tồn đã trả về mặc định:
--    SELECT COALESCE(SUM(ptn_daban), 0) FROM phong_ton_ngay;                      -- 0
--    SELECT t.dvks_ma, t.dvtn_conlai, d.dvks_soluotphucphutoidatrongngay AS cap
--      FROM dichvutonngay t JOIN dichvuks d ON d.dvks_ma = t.dvks_ma;              -- bằng nhau
