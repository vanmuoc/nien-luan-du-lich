-- 011_dichvutonngay_mau.sql
-- Dữ liệu mẫu để thấy trạng thái "Hết chỗ" / "còn N" trên giao diện khách
-- (UC-KH-DATPHONG-02). Chạy **sau** 011_dichvutonngay.sql, chạy lại nhiều lần vẫn an toàn.
--
-- Chỉ đụng bảng `dichvutonngay`, không sửa cấu trúc bảng nào.
-- Xoá dữ liệu mẫu:
--   DELETE FROM dichvutonngay WHERE dvks_ma = 'DVS0000002';

BEGIN;

-- DVS0000002 = "Buffet sáng" của KS0000002 (trần 200 suất/ngày).
--   ngày mai  : 0 suất  ⇒ chip "Hết chỗ", không chọn được
--   ngày kia  : 3 suất  ⇒ chip "còn 3"
INSERT INTO dichvutonngay (dvks_ma, dvtn_ngay, dvtn_conlai)
SELECT 'DVS0000002', CURRENT_DATE + 1, 0
 WHERE EXISTS (SELECT 1 FROM dichvuks WHERE dvks_ma = 'DVS0000002')
ON CONFLICT (dvks_ma, dvtn_ngay) DO UPDATE
  SET dvtn_conlai = EXCLUDED.dvtn_conlai, dvtn_capnhat = now();

INSERT INTO dichvutonngay (dvks_ma, dvtn_ngay, dvtn_conlai)
SELECT 'DVS0000002', CURRENT_DATE + 2, 3
 WHERE EXISTS (SELECT 1 FROM dichvuks WHERE dvks_ma = 'DVS0000002')
ON CONFLICT (dvks_ma, dvtn_ngay) DO UPDATE
  SET dvtn_conlai = EXCLUDED.dvtn_conlai, dvtn_capnhat = now();

-- Kiểm sau khi chạy:
--   SELECT dvks_ma, dvtn_ngay, dvtn_conlai
--     FROM dichvutonngay WHERE dvks_ma = 'DVS0000002' ORDER BY dvtn_ngay;

COMMIT;
