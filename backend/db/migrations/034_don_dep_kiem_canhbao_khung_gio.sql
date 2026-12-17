-- 034_don_dep_kiem_canhbao_khung_gio.sql
-- DỌN đơn KIỂM THỬ của bước xác nhận khung giờ (`UC-KH-DATPHONG-03` §6.1, `DP-01..DP-06`).
-- Đơn `HD00000002` do chính khách `KH00000002` tạo qua giao diện ngày 17/12/2026
-- (đơn nháp của luồng kiểm, đã ở `TTD02` — “Khách đóng mã QR khi chưa thanh toán”,
-- tồn `phong_ton_ngay.ptn_daban` đã hoàn về 0). Chỉ DML, không đổi cấu trúc.
--
-- `HD00000001` (P0000068, tạo 17/12/2026 12:54) là đơn kiểm của lần chạy trước,
-- KHÔNG nằm trong file này vì không rõ có phải do AI tạo hay không — cần người dùng xác nhận.

BEGIN;

DELETE FROM chitiettrangthai_hdks
 WHERE hdks_ma = 'HD00000002';

DELETE FROM chitiethd_dvks
 WHERE hdks_ma = 'HD00000002';

DELETE FROM chitiethd_phong
 WHERE hdks_ma = 'HD00000002';

DELETE FROM hoadonkhachsan
 WHERE hdks_ma = 'HD00000002';

-- Dòng tồn phát sinh khi giữ chỗ, đã hoàn về 0 ⇒ xoá cho sạch.
DELETE FROM phong_ton_ngay
 WHERE ptn_daban = 0
   AND phong_ma = 'P0000044'
   AND ((kg_ma = 'KG00000006' AND ptn_ngay = DATE '2026-12-17')
     OR (kg_ma = 'KG00000007' AND ptn_ngay = DATE '2026-12-18'));

COMMIT;

-- Kiểm: cả 4 câu dưới phải trả 0.
-- SELECT count(*) FROM hoadonkhachsan WHERE hdks_ma = 'HD00000002';
-- SELECT count(*) FROM chitiethd_phong WHERE hdks_ma = 'HD00000002';
-- SELECT count(*) FROM chitiettrangthai_hdks WHERE hdks_ma = 'HD00000002';
-- SELECT count(*) FROM phong_ton_ngay WHERE phong_ma = 'P0000044' AND ptn_daban <> 0;
