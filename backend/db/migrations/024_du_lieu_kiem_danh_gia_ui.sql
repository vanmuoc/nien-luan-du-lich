-- 024_du_lieu_kiem_danh_gia_ui.sql
-- MỤC ĐÍCH: dữ liệu KIỂM THỬ cho UC-KH-DANHGIA-01 — không phải schema.
--
-- Sau khi đặt đơn **HD00000003** bằng giao diện khách (phòng P0000132 khung
-- 18:00-20:00 hôm nay + 1 suất buffet sáng 17/12), file này:
--   1. Đánh dấu giao dịch TT00000003 và đơn HD00000003 là đã thanh toán
--      (mô phỏng webhook SePay đã xác nhận — môi trường dev không có tiền thật).
--   2. Lùi ngày dùng về quá khứ để thoả điều kiện đánh giá `DG-01`:
--      phòng `CURRENT_DATE - 1`, dịch vụ `CURRENT_DATE - 2`.
--
-- Dọn bằng `025_don_dep_kiem_danh_gia_ui.sql`.

BEGIN;

UPDATE thanhtoan_hdks
   SET tt_trangthai = 'DA_THANH_TOAN',
       tt_thoidiemtt = now(),
       tt_ma_giaodich = 'KIEMTHU-DANHGIA',
       tt_congtt = 'KIEMTHU'
 WHERE tt_ma = 'TT00000003'
   AND hdks_ma = 'HD00000003';

UPDATE hoadonkhachsan
   SET hdks_trangthai_tt = 'DA_THANH_TOAN',
       hdks_hanthanhtoan = NULL,
       hdks_phisan_han = CURRENT_DATE + 15
 WHERE hdks_ma = 'HD00000003';

UPDATE chitiethd_phong
   SET cthd_phong_ngay = CURRENT_DATE - 1
 WHERE hdks_ma = 'HD00000003';

UPDATE chitiethd_dvks
   SET cthd_dvks_ngay = CURRENT_DATE - 2
 WHERE hdks_ma = 'HD00000003';

COMMIT;

-- Kiểm: trạng thái đã thanh toán, cả hai ngày đều < CURRENT_DATE.
-- SELECT hdks_ma, hdks_trangthai_tt FROM hoadonkhachsan WHERE hdks_ma = 'HD00000003';
-- SELECT hdks_ma, phong_ma, kg_ma, cthd_phong_ngay FROM chitiethd_phong WHERE hdks_ma = 'HD00000003';
-- SELECT hdks_ma, dvks_ma, cthd_dvks_ngay FROM chitiethd_dvks WHERE hdks_ma = 'HD00000003';
