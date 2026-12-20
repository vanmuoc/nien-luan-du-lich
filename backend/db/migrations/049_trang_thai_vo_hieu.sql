-- 049_trang_thai_vo_hieu.sql
-- Mục đích: bảo đảm có dòng `trang_thai_phong` mã TTP04 "Vô Hiệu" — trạng thái hệ thống mà
--           lưới tra cứu dùng để ẩn/ngừng bán phòng (UC-KS-VOHIEU-01). Repo KHÔNG có seed cho
--           bảng này (4 mã TTP01..TTP04 chỉ tồn tại trong DB đang chạy), nên DB dựng mới sẽ
--           thiếu mã và thao tác vô hiệu phòng không chạy được.
-- Loại: CHỈ DML. Không có DDL, không đổi bảng/cột/index/khóa.
-- Dọn dẹp: 049_trang_thai_vo_hieu.down.sql (chỉ xoá khi chưa có dòng chi tiết nào dùng TTP04).
--
-- Kiểm TRƯỚC khi chạy — đếm số dòng mã TTP04 (0 = chưa có, 1 = đã có):
--   SELECT COUNT(*) FROM trang_thai_phong WHERE ttp_ma = 'TTP04';
--
-- Chạy (dùng đúng .env của backend, không cần nhập mật khẩu):
--   cd backend
--   node -e "const db=require('./src/config/db');const fs=require('fs');db.query(fs.readFileSync('db/migrations/049_trang_thai_vo_hieu.sql','utf8')).then(()=>console.log('049 OK')).catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>db.pool.end())"
--
-- Kiểm SAU khi chạy — phải ra ttp_ma = TTP04, ttp_ten = Vô Hiệu:
--   SELECT ttp_ma, ttp_ten FROM trang_thai_phong WHERE ttp_ma = 'TTP04';

BEGIN;

INSERT INTO trang_thai_phong (ttp_ma, ttp_ten)
VALUES ('TTP04', 'Vô Hiệu')
ON CONFLICT (ttp_ma) DO NOTHING;

COMMIT;
