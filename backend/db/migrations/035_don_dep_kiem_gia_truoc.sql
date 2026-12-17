-- 035_don_dep_kiem_gia_truoc.sql
-- DỌN dữ liệu KIỂM THỬ của UC-KS-PHONG-01 / UC-KS-PHONG-02 (chèn giá bán trước).
-- Chỉ DML — không đổi cấu trúc.
--
-- Bộ kiểm thử không cần seed: nhóm P0000009 (KS0000001) đã sẵn ở đúng ca bí — cả 10
-- phòng chỉ có dòng `MẶC ĐỊNH` bắt đầu 18/12/2026, không có giá hiệu lực hôm nay 17/12.
-- API được kiểm bằng cách lưu giá 17/12 (một phòng + hàng loạt), rồi file này xoá đúng
-- các dòng sinh ra trong lúc kiểm:
--   1) nhóm P0000009..P0000018 — mọi dòng `MẶC ĐỊNH` bắt đầu 17/12/2026;
--   2) dòng thử ban đầu trên P0000052 / KG00000002 (20/12/2026) — không dùng nữa.
--
-- Chạy: psql -f backend/db/migrations/035_don_dep_kiem_gia_truoc.sql
-- Kiểm: SELECT count(*) FROM gia_phong
--        WHERE gp_ten_dot = 'MẶC ĐỊNH'
--          AND gp_ngaybatdau = DATE '2026-12-17'
--          AND phong_ma IN ('P0000009','P0000010','P0000011','P0000012','P0000013',
--                           'P0000014','P0000015','P0000016','P0000017','P0000018');
--       -- 0
--       SELECT count(*) FROM gia_phong
--        WHERE phong_ma = 'P0000052' AND kg_ma = 'KG00000002';  -- 0

BEGIN;

DELETE FROM gia_phong
 WHERE gp_ten_dot = 'MẶC ĐỊNH'
   AND gp_ngaybatdau = DATE '2026-12-17'
   AND phong_ma IN (
     'P0000009', 'P0000010', 'P0000011', 'P0000012', 'P0000013',
     'P0000014', 'P0000015', 'P0000016', 'P0000017', 'P0000018'
   );

DELETE FROM gia_phong
 WHERE phong_ma = 'P0000052'
   AND kg_ma = 'KG00000002'
   AND gp_ten_dot = 'MẶC ĐỊNH'
   AND gp_ngaybatdau = DATE '2026-12-20';

COMMIT;
