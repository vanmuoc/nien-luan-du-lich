-- 049_trang_thai_vo_hieu.down.sql
-- Hoàn nguyên 049_trang_thai_vo_hieu.sql: xoá mã TTP04 "Vô Hiệu".
-- CHỈ chạy khi KHÔNG còn dòng `chi_tiet_tt_phong` nào dùng TTP04 — nếu còn, câu DELETE sẽ bị
-- FK RESTRICT chặn (đúng ý: không xoá trạng thái đang được dùng). Chỉ là DML.
--
-- Kiểm TRƯỚC khi chạy — phải ra 0:
--   SELECT COUNT(*) FROM chi_tiet_tt_phong WHERE ttp_ma = 'TTP04';
--
-- Chạy:
--   cd backend
--   node -e "const db=require('./src/config/db');const fs=require('fs');db.query(fs.readFileSync('db/migrations/049_trang_thai_vo_hieu.down.sql','utf8')).then(()=>console.log('049 down OK')).catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>db.pool.end())"

BEGIN;

DELETE FROM trang_thai_phong WHERE ttp_ma = 'TTP04';

COMMIT;
