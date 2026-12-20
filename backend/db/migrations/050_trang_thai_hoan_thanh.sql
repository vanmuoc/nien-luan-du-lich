-- 050_trang_thai_hoan_thanh.sql
-- Mục đích: bổ sung trạng thái đơn TTD03 "Hoàn thành" và ghi mốc cho các đơn **đã kết thúc**
--           đang có trong DB (UC-KH-TAIKHOAN-03, nhóm luật DH-03..DH-05).
--           Trước migration này `trangthaidon` chỉ có TTD01 "Đã đặt" và TTD02 "Đã huỷ", nên
--           đơn đã trả đủ phòng vẫn hiện "Đã đặt" với khách.
-- Loại: CHỈ DML. Không có DDL, không đổi bảng/cột/index/khóa.
-- Dọn dẹp: 050_trang_thai_hoan_thanh.down.sql
--
-- Điều kiện backfill (đúng luật đã chốt 20/12/2026):
--   1. `hoadonkhachsan.hdks_trangthai_tt = 'DA_THANH_TOAN'`.
--   2. Trạng thái mới nhất trong `chitiettrangthai_hdks` khác `TTD02` (đơn đã huỷ bỏ qua).
--   3. Đơn **có** suất phòng trong `phong_da_dat`.
--   4. Một trong hai:
--      a. **Đã trả đủ** mọi suất: không còn suất nào thiếu `checkin_hdks.cko_luc`;
--      b. **Đã qua ngày sử dụng**: `MAX(chitiethd_phong.cthd_phong_ngay) < CURRENT_DATE`
--         (cùng mốc "ngày đã qua" của DG-01b nên nhãn và điều kiện đánh giá không lệch).
--
-- Kiểm TRƯỚC khi chạy — đếm đơn sẽ được đánh dấu hoàn thành (dự kiến 7 với dữ liệu dev):
--   SELECT COUNT(*) FROM hoadonkhachsan h
--    WHERE h.hdks_trangthai_tt = 'DA_THANH_TOAN'
--      AND EXISTS (SELECT 1 FROM phong_da_dat d WHERE d.hdks_ma = h.hdks_ma)
--      AND ((SELECT MAX(c.cthd_phong_ngay) FROM chitiethd_phong c WHERE c.hdks_ma = h.hdks_ma) < CURRENT_DATE
--        OR NOT EXISTS (SELECT 1 FROM phong_da_dat d
--                         LEFT JOIN checkin_hdks k ON k.hdks_ma = d.hdks_ma AND k.pdd_donvi = d.pdd_donvi
--                        WHERE d.hdks_ma = h.hdks_ma AND k.cko_luc IS NULL));
--
-- Chạy (dùng đúng .env của backend, không cần nhập mật khẩu):
--   cd backend
--   node -e "const db=require('./src/config/db');const fs=require('fs');db.query(fs.readFileSync('db/migrations/050_trang_thai_hoan_thanh.sql','utf8')).then(()=>console.log('050 OK')).catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>db.pool.end())"
--
-- Kiểm SAU khi chạy — phải ra TTD03 / Hoàn thành:
--   SELECT ttd_ma, ttd_ten FROM trangthaidon WHERE ttd_ma = 'TTD03';
--   SELECT hdks_ma, cttt_hdks_thoidiem, cttt_hdks_ghichu
--     FROM chitiettrangthai_hdks WHERE ttd_ma = 'TTD03' ORDER BY hdks_ma;

BEGIN;

-- 1. Danh mục trạng thái (dữ liệu, không phải cấu trúc).
INSERT INTO trangthaidon (ttd_ma, ttd_ten, ttd_mota)
VALUES ('TTD03', 'Hoàn thành', 'Đơn đã trả đủ các suất phòng hoặc đã qua ngày sử dụng')
ON CONFLICT (ttd_ma) DO NOTHING;

-- 2. Backfill mốc cho đơn đã kết thúc trước khi có trạng thái này.
INSERT INTO chitiettrangthai_hdks (hdks_ma, ttd_ma, cttt_hdks_thoidiem, cttt_hdks_ghichu)
SELECT h.hdks_ma, 'TTD03', now(), 'Hệ thống: đơn đã kết thúc (backfill 050)'
  FROM hoadonkhachsan h
 WHERE h.hdks_trangthai_tt = 'DA_THANH_TOAN'
   AND COALESCE((
         SELECT ct.ttd_ma
           FROM chitiettrangthai_hdks ct
          WHERE ct.hdks_ma = h.hdks_ma
          ORDER BY ct.cttt_hdks_thoidiem DESC, ct.ttd_ma DESC
          LIMIT 1
       ), 'TTD01') <> 'TTD02'
   AND EXISTS (SELECT 1 FROM phong_da_dat d WHERE d.hdks_ma = h.hdks_ma)
   AND (
        NOT EXISTS (
          SELECT 1
            FROM phong_da_dat d
            LEFT JOIN checkin_hdks k
                   ON k.hdks_ma = d.hdks_ma AND k.pdd_donvi = d.pdd_donvi
           WHERE d.hdks_ma = h.hdks_ma
             AND k.cko_luc IS NULL
        )
     OR (SELECT MAX(c.cthd_phong_ngay)
           FROM chitiethd_phong c
          WHERE c.hdks_ma = h.hdks_ma) < CURRENT_DATE
   )
   AND NOT EXISTS (SELECT 1 FROM chitiettrangthai_hdks x
                    WHERE x.hdks_ma = h.hdks_ma AND x.ttd_ma = 'TTD03');

COMMIT;
