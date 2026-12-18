-- 045_don_dep_du_lieu_kiem_thu_giu_cho.sql
-- MỤC ĐÍCH: dọn **dữ liệu kiểm thử** của đợt nghiệm thu "giữ chỗ 2 phút" + "khách lưu trú"
-- ngày 18/12/2026 (`TT-01..TT-14`, `CI-21..CI-25`, UC-KH-THANHTOAN-01, UC-KS-CHUYENTIENTRE-01,
-- UC-KS-CHECKIN-01). Đây là **file dọn**, không phải migration cấu trúc: không tạo/đổi bảng,
-- cột, index nào.
--
-- Đã dọn trong lần chạy đầu (đợt kiểm API "giữ chỗ"): khách `KH00000003` "Khach Verify TT",
-- đơn `HD00000001` và sổ `TT00000009..TT00000012`, log webhook `whl_sepay_id` 991001..991005.
--
-- Lần chạy thứ hai (kiểm "khách lưu trú", tài khoản seed `KH00000002`):
--   - Đơn `HD00000002` (2 suất `KG00000009` ngày 18/12/2026, phòng vật lý `P0000065`,
--     `P0000066`), đã thanh toán qua webhook `whl_sepay_id` 992001, sổ `TT00000010`.
--   - Lượt nhận phòng `checkin_hdks` + danh sách khách `checkin_khach` của đơn đó: xoá theo
--     FK `ON DELETE CASCADE` khi xoá đơn.
--
-- ⚠️ Đơn `HD00000001` **hiện tại** là đơn thật của người dùng (đang `DA_THANH_TOAN`) nên file
-- này **không** đụng tới: mọi bước đều khoá theo đúng `HD00000002` + `TT00000010` và có
-- điều kiện bảo vệ (chỉ xoá sổ `TT` khi không còn `thanhtoan_hdks` tham chiếu).
--
-- Chạy:
--   psql -h localhost -p 5432 -U postgres -d ThuongMaiDienTuDuLich -f backend/db/migrations/045_don_dep_du_lieu_kiem_thu_giu_cho.sql
-- Kiểm sau khi chạy (phải ra 0 / 0 / 0):
--   SELECT count(*) FROM hoadonkhachsan WHERE hdks_ma = 'HD00000002';
--   SELECT count(*) FROM lan_thanh_toan WHERE ltt_ma = 'TT00000010';
--   SELECT count(*) FROM webhook_sepay_log WHERE whl_sepay_id = 992001;

BEGIN;

-- 0) Chốt đơn kiểm thử vào bảng tạm (có điều kiện, không xoá nhầm đơn thật).
CREATE TEMP TABLE don_kiem_thu ON COMMIT DROP AS
SELECT h.hdks_ma
  FROM hoadonkhachsan h
 WHERE h.hdks_ma = 'HD00000002'
   AND h.hdks_tenkhach = 'Luu Van Muoc'
   AND h.hdks_trangthai_tt = 'DA_THANH_TOAN'
   AND EXISTS (
     SELECT 1 FROM lan_thanh_toan l
      WHERE l.hdks_ma = h.hdks_ma AND l.ltt_ma = 'TT00000010'
   );

-- 1) Hoàn tồn **phòng**: trả lại số đã bán của từng (phòng, khung giờ, ngày).
UPDATE phong_ton_ngay ptn
   SET ptn_daban = GREATEST(ptn.ptn_daban - x.sl, 0)
  FROM (
    SELECT ctp.phong_ma,
           ctp.kg_ma,
           ctp.cthd_phong_ngay AS ngay,
           SUM(ctp.cthd_phong_soluong) AS sl
      FROM chitiethd_phong ctp
      JOIN don_kiem_thu d ON d.hdks_ma = ctp.hdks_ma
     GROUP BY 1, 2, 3
  ) x
 WHERE ptn.phong_ma = x.phong_ma
   AND ptn.kg_ma = x.kg_ma
   AND ptn.ptn_ngay = x.ngay;

-- 2) Hoàn tồn **dịch vụ**: cộng lại số lượt đã dùng, không vượt trần/ngày của dịch vụ.
UPDATE dichvutonngay dvtn
   SET dvtn_conlai = LEAST(
         dvtn.dvtn_conlai + x.sl,
         COALESCE(
           (SELECT d.dvks_soluotphucphutoidatrongngay FROM dichvuks d WHERE d.dvks_ma = dvtn.dvks_ma),
           dvtn.dvtn_conlai + x.sl
         )
       )
  FROM (
    SELECT ctd.dvks_ma,
           ctd.cthd_dvks_ngay AS ngay,
           SUM(ctd.cthd_dvks_soluong) AS sl
      FROM chitiethd_dvks ctd
      JOIN don_kiem_thu d ON d.hdks_ma = ctd.hdks_ma
     GROUP BY 1, 2
  ) x
 WHERE dvtn.dvks_ma = x.dvks_ma
   AND dvtn.dvtn_ngay = x.ngay;

-- 3) Nhả gán phòng (lưới tồn phòng/lễ tân) và xoá lượt nhận phòng + khách lưu trú của đơn.
DELETE FROM phong_da_dat p
 USING don_kiem_thu d
 WHERE p.hdks_ma = d.hdks_ma;

DELETE FROM checkin_hdks c
 USING don_kiem_thu d
 WHERE c.hdks_ma = d.hdks_ma;

-- 4) Xoá đơn kiểm thử; `thanhtoan_hdks`, `chitiethd_*`, `lichsutrangthai_hdks`… xoá theo FK.
DELETE FROM hoadonkhachsan h
 USING don_kiem_thu d
 WHERE h.hdks_ma = d.hdks_ma;

-- 5) Xoá sổ lần thanh toán của đợt kiểm thử, chỉ khi không còn hóa đơn nào tham chiếu.
DELETE FROM lan_thanh_toan l
 WHERE l.ltt_ma = 'TT00000010'
   AND NOT EXISTS (SELECT 1 FROM thanhtoan_hdks t WHERE t.tt_ma = l.ltt_ma)
   AND NOT EXISTS (SELECT 1 FROM hoadonkhachsan h WHERE h.hdks_ma = l.hdks_ma);

-- 6) Xoá log webhook giả lập của đợt kiểm thử.
DELETE FROM webhook_sepay_log
 WHERE whl_sepay_id = 992001;

COMMIT;
