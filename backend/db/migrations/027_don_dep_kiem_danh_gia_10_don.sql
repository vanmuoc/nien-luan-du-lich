-- 027_don_dep_kiem_danh_gia_10_don.sql
-- DỌN 10 đơn KIỂM THỬ của `026_du_lieu_kiem_danh_gia_10_don.sql` (HD00000003…HD00000012)
-- cùng toàn bộ nhận xét/phản hồi/giao dịch đi kèm (CASCADE), rồi tính lại điểm khách sạn.
-- Chỉ DML. KHÔNG chạy file này trước khi kiểm xong.

BEGIN;

DELETE FROM hoadonkhachsan
 WHERE hdks_ma IN ('HD00000003', 'HD00000004', 'HD00000005', 'HD00000006', 'HD00000007',
                   'HD00000008', 'HD00000009', 'HD00000010', 'HD00000011', 'HD00000012');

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

-- Kiểm: 0 dòng còn lại; `ks_danhgia` = NULL khi không còn nhận xét phòng nào.
-- SELECT count(*) FROM hoadonkhachsan WHERE hdks_ma BETWEEN 'HD00000003' AND 'HD00000012';
-- SELECT count(*) FROM danhgiaphong WHERE hdks_ma BETWEEN 'HD00000003' AND 'HD00000012';
-- SELECT count(*) FROM danhgiadichvuks WHERE hdks_ma BETWEEN 'HD00000003' AND 'HD00000012';
-- SELECT ks_ma, ks_danhgia FROM khachsan WHERE ks_ma = 'KS0000001';
