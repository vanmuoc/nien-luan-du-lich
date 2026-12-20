-- 050_trang_thai_hoan_thanh.down.sql
-- Mục đích: gỡ thay đổi của 050_trang_thai_hoan_thanh.sql — xoá mốc TTD03 rồi xoá danh mục
--           TTD03. CHỈ DML.
-- Lưu ý: xoá mốc TTD03 làm các đơn đã hoàn thành quay lại trạng thái trước đó (TTD01) — đúng
--        hành vi trước migration; dữ liệu đơn/phòng/tiền không đổi.
-- FK `chitiettrangthai_hdks.ttd_ma` là ON DELETE RESTRICT nên phải xoá mốc trước.
--
-- Chạy:
--   cd backend
--   node -e "const db=require('./src/config/db');const fs=require('fs');db.query(fs.readFileSync('db/migrations/050_trang_thai_hoan_thanh.down.sql','utf8')).then(()=>console.log('050 down OK')).catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>db.pool.end())"
--
-- Kiểm SAU khi chạy — cả hai phải trả 0:
--   SELECT COUNT(*) FROM chitiettrangthai_hdks WHERE ttd_ma = 'TTD03';
--   SELECT COUNT(*) FROM trangthaidon WHERE ttd_ma = 'TTD03';

BEGIN;

DELETE FROM chitiettrangthai_hdks WHERE ttd_ma = 'TTD03';

DELETE FROM trangthaidon
 WHERE ttd_ma = 'TTD03'
   AND NOT EXISTS (SELECT 1 FROM chitiettrangthai_hdks WHERE ttd_ma = 'TTD03');

COMMIT;
