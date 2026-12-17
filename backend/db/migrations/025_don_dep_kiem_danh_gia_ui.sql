-- 025_don_dep_kiem_danh_gia_ui.sql
-- DỌN dữ liệu KIỂM THỬ của UC-KH-DANHGIA-01 / UC-KS-DANHGIA-02 (đã tạo bằng 023 + 024
-- và bằng giao diện khách). Chỉ DML — không đổi cấu trúc.
--
-- Xoá: đơn HD00000003 (cascade chi tiết/trạng thái/thanh toán/nhận xét), tồn + giá +
-- khung giờ 18:00-20:00 (KG00000007) của phòng P0000132, hoàn 1 suất buffet 17/12,
-- và tính lại điểm khách sạn KS0000001 (không còn nhận xét phòng ⇒ NULL).

BEGIN;

DELETE FROM hoadonkhachsan WHERE hdks_ma = 'HD00000003';

UPDATE dichvutonngay
   SET dvtn_conlai = LEAST(dvtn_conlai + 1, (SELECT dvks_soluotphucphutoidatrongngay
                                               FROM dichvuks WHERE dvks_ma = 'DVS0000001')),
       dvtn_capnhat = now()
 WHERE dvks_ma = 'DVS0000001'
   AND dvtn_ngay = DATE '2026-12-17';

DELETE FROM phong_ton_ngay WHERE kg_ma = 'KG00000007' AND phong_ma = 'P0000132';
DELETE FROM gia_phong      WHERE kg_ma = 'KG00000007';
DELETE FROM phong_khung_gio WHERE kg_ma = 'KG00000007';

UPDATE khachsan ks
   SET ks_danhgia = (
         SELECT ROUND(AVG(d.dgp_sao), 2)
           FROM danhgiaphong d
           JOIN phong p ON p.phong_ma = d.phong_ma
           JOIN danhmucphong dmp ON dmp.dmp_ma = p.dmp_ma
          WHERE dmp.ks_ma = ks.ks_ma
       )
 WHERE ks.ks_ma = 'KS0000001';

COMMIT;

-- Kiểm: tất cả phải trả 0 dòng / NULL.
-- SELECT count(*) FROM hoadonkhachsan WHERE hdks_ma = 'HD00000003';
-- SELECT count(*) FROM danhgiaphong WHERE hdks_ma = 'HD00000003';
-- SELECT count(*) FROM danhgiadichvuks WHERE hdks_ma = 'HD00000003';
-- SELECT count(*) FROM phong_khung_gio WHERE kg_ma = 'KG00000007';
-- SELECT count(*) FROM gia_phong WHERE kg_ma = 'KG00000007';
-- SELECT count(*) FROM phong_ton_ngay WHERE kg_ma = 'KG00000007';
-- SELECT dvtn_conlai FROM dichvutonngay WHERE dvks_ma = 'DVS0000001' AND dvtn_ngay = DATE '2026-12-17';
-- SELECT ks_ma, ks_danhgia FROM khachsan WHERE ks_ma = 'KS0000001';
