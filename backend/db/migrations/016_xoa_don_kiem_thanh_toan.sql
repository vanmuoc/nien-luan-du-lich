-- 016_xoa_don_kiem_thanh_toan.sql
-- Dọn dữ liệu kiểm thử của UC-KH-THANHTOAN-01 (thanh toán QR + webhook SePay).
--
-- ⚠️ CHỈ DÙNG CHO CSDL DEV. Người dùng chạy tay, AI **không** chạy (DB-RO-01..07).
-- Chỉ xoá đúng 8 đơn do các lần kiểm thử ngày 16/12/2026 tạo ra:
--   HD00000001  chưa thanh toán (để quá hạn 15 phút)
--   HD00000002  chưa thanh toán (để quá hạn 15 phút)
--   HD00000003  đã thanh toán thử bằng webhook tự ký (TT00000001)
--   HD00000004  chưa thanh toán (để quá hạn 15 phút)
--   HD00000005  huỷ bằng API `/cancel` (TT00000004, giao dịch HUY)
--   HD00000006  đã thanh toán bằng webhook tự ký (TT00000005)
--   HD00000007  đặt từ UI rồi trả tiền bằng webhook (TT00000006)
--   HD00000008  đặt từ UI rồi bấm "Huỷ đơn" (TT00000007, giao dịch HUY)
--
-- Tồn phòng/dịch vụ chỉ được hoàn cho đơn **chưa** bị quét quá hạn: đơn đã có mốc
-- trạng thái mới nhất là TTD02 thì `thanhToanService.huyDonQuaHan` đã hoàn tồn rồi.
--
-- Bước 0 xoá luôn tài khoản nhận tiền giả (KS00000002/NHG01, số `0123456789`,
-- chủ tài khoản `NGUYEN VAN A`) do lần kiểm thử tạo. **Muốn giữ lại để xem giao diện
-- /hotel/tai-khoan-nhan-tien** thì comment bước 0 rồi thay bằng số tài khoản thật.

BEGIN;

-- 0. Xoá tài khoản nhận tiền giả của lần kiểm thử.
DELETE FROM thongtinnhantien_khachsan
 WHERE ks_ma = 'KS00000002'
   AND nhg_ma = 'NHG01';

-- 1. Hoàn tồn phòng cho đơn CHƯA bị huỷ tự động.
WITH don_xoa AS (
  SELECT hdks_ma
    FROM hoadonkhachsan
   WHERE hdks_ma IN ('HD00000001', 'HD00000002', 'HD00000003', 'HD00000004', 'HD00000005', 'HD00000006', 'HD00000007', 'HD00000008')
),
can_hoan AS (
  SELECT x.hdks_ma
    FROM don_xoa x
   WHERE COALESCE(
           (
             SELECT c.ttd_ma
               FROM chitiettrangthai_hdks c
              WHERE c.hdks_ma = x.hdks_ma
              ORDER BY c.cttt_hdks_thoidiem DESC, c.ttd_ma DESC
              LIMIT 1
           ),
           ''
         ) <> 'TTD02'
)
UPDATE phong_ton_ngay t
   SET ptn_daban = GREATEST(t.ptn_daban - d.sl, 0),
       ptn_capnhat = now()
  FROM (
    SELECT p.phong_ma, p.kg_ma, p.cthd_phong_ngay AS ngay, SUM(p.cthd_phong_soluong) AS sl
      FROM chitiethd_phong p
      JOIN can_hoan c ON c.hdks_ma = p.hdks_ma
     GROUP BY 1, 2, 3
  ) d
 WHERE t.phong_ma = d.phong_ma
   AND t.kg_ma = d.kg_ma
   AND t.ptn_ngay = d.ngay;

-- 2. Hoàn tồn dịch vụ (lần kiểm thử không đặt dịch vụ — câu lệnh để đủ cặp với bước 1).
WITH don_xoa AS (
  SELECT hdks_ma
    FROM hoadonkhachsan
   WHERE hdks_ma IN ('HD00000001', 'HD00000002', 'HD00000003', 'HD00000004', 'HD00000005', 'HD00000006', 'HD00000007', 'HD00000008')
),
can_hoan AS (
  SELECT x.hdks_ma
    FROM don_xoa x
   WHERE COALESCE(
           (
             SELECT c.ttd_ma
               FROM chitiettrangthai_hdks c
              WHERE c.hdks_ma = x.hdks_ma
              ORDER BY c.cttt_hdks_thoidiem DESC, c.ttd_ma DESC
              LIMIT 1
           ),
           ''
         ) <> 'TTD02'
)
UPDATE dichvutonngay t
   SET dvtn_conlai = t.dvtn_conlai + d.sl,
       dvtn_capnhat = now()
  FROM (
    SELECT v.dvks_ma, v.cthd_dvks_ngay AS ngay, SUM(v.cthd_dvks_soluong) AS sl
      FROM chitiethd_dvks v
      JOIN can_hoan c ON c.hdks_ma = v.hdks_ma
     GROUP BY 1, 2
  ) d
 WHERE t.dvks_ma = d.dvks_ma
   AND t.dvtn_ngay = d.ngay;

-- 3. Xoá giao dịch QR + nhật ký webhook của lần kiểm thử.
DELETE FROM thanhtoan_hdks
 WHERE hdks_ma IN ('HD00000001', 'HD00000002', 'HD00000003', 'HD00000004', 'HD00000005', 'HD00000006', 'HD00000007', 'HD00000008');

DELETE FROM webhook_sepay_log
 WHERE whl_ks_ma = 'KS00000002'
   AND whl_nhanluc >= TIMESTAMP '2026-12-16 00:00:00+07'
   AND whl_nhanluc <  TIMESTAMP '2026-12-17 00:00:00+07';

-- 4. Xoá đơn + chi tiết + lịch sử trạng thái.
DELETE FROM chitiettrangthai_hdks
 WHERE hdks_ma IN ('HD00000001', 'HD00000002', 'HD00000003', 'HD00000004', 'HD00000005', 'HD00000006', 'HD00000007', 'HD00000008');

DELETE FROM chitiethd_phong
 WHERE hdks_ma IN ('HD00000001', 'HD00000002', 'HD00000003', 'HD00000004', 'HD00000005', 'HD00000006', 'HD00000007', 'HD00000008');

DELETE FROM chitiethd_dvks
 WHERE hdks_ma IN ('HD00000001', 'HD00000002', 'HD00000003', 'HD00000004', 'HD00000005', 'HD00000006', 'HD00000007', 'HD00000008');

DELETE FROM hoadonkhachsan
 WHERE hdks_ma IN ('HD00000001', 'HD00000002', 'HD00000003', 'HD00000004', 'HD00000005', 'HD00000006', 'HD00000007', 'HD00000008');

COMMIT;

-- Kiểm sau khi chạy (mọi câu phải trả 0):
--   SELECT count(*) FROM hoadonkhachsan
--    WHERE hdks_ma IN ('HD00000001','HD00000002','HD00000003','HD00000004',
--                      'HD00000005','HD00000006','HD00000007','HD00000008');
--   SELECT count(*) FROM thanhtoan_hdks;
--   SELECT count(*) FROM webhook_sepay_log
--    WHERE whl_ks_ma = 'KS00000002'
--      AND whl_nhanluc >= TIMESTAMP '2026-12-16 00:00:00+07'
--      AND whl_nhanluc <  TIMESTAMP '2026-12-17 00:00:00+07';
--   SELECT phong_ma, kg_ma, ptn_ngay, ptn_daban FROM phong_ton_ngay
--    WHERE ptn_ngay = DATE '2026-12-16' AND ptn_daban > 0;   -- phải rỗng
--   SELECT count(*) FROM thongtinnhantien_khachsan
--    WHERE ks_ma = 'KS00000002' AND nhg_ma = 'NHG01';        -- phải 0
