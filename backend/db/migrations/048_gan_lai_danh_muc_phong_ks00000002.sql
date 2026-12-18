-- 048_gan_lai_danh_muc_phong_ks00000002.sql
-- Mục đích: sửa dữ liệu lệch do seed — 32 phòng của KS00000002 ("Vinpearl Beachfront
--           Nha Trang") đang trỏ `phong.dmp_ma` sang 3 danh mục phòng của KS0000001.
--           Nhân bản 3 danh mục đó thành danh mục riêng của KS00000002 rồi gán lại phòng,
--           nên không đụng dữ liệu của KS0000001.
-- Loại: CHỈ DML. Không có DDL, không đổi bảng/cột/index/khóa.
-- Dọn dẹp: 048_gan_lai_danh_muc_phong_ks00000002.down.sql
--
-- Kiểm TRƯỚC khi chạy — phải ra 32:
--   SELECT COUNT(*) FROM phong p
--     JOIN tang t ON t.tang_stt = p.tang_stt
--     JOIN khu k ON k.khu_ma = t.khu_ma
--    WHERE k.ks_ma = 'KS00000002'
--      AND p.dmp_ma IN ('DMP0000001','DMP0000002','DMP0000003');
--
-- Chạy (dùng đúng .env của backend, không cần nhập mật khẩu):
--   cd backend
--   node -e "const db=require('./src/config/db');const fs=require('fs');db.query(fs.readFileSync('db/migrations/048_gan_lai_danh_muc_phong_ks00000002.sql','utf8')).then(()=>console.log('048 OK')).catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>db.pool.end())"
--
-- Kiểm SAU khi chạy — phải ra dung_khach_san = 32, sai_khach_san = 0:
--   SELECT COUNT(*) FILTER (WHERE dmp.ks_ma = 'KS00000002') AS dung_khach_san,
--          COUNT(*) FILTER (WHERE dmp.ks_ma <> 'KS00000002') AS sai_khach_san
--     FROM phong p
--     JOIN danhmucphong dmp ON dmp.dmp_ma = p.dmp_ma
--     JOIN tang t ON t.tang_stt = p.tang_stt
--     JOIN khu k ON k.khu_ma = t.khu_ma
--    WHERE k.ks_ma = 'KS00000002';
--
-- Lưu ý: mã mới DMP0000015..DMP0000017 đang trống tại thời điểm 18/12/2026
--        (mã lớn nhất trong `danhmucphong` là DMP0000014).
BEGIN;

INSERT INTO danhmucphong (dmp_ma, dmp_ten, dmp_mota, dmp_icon, ks_ma)
SELECT v.dmp_ma_moi, d.dmp_ten, d.dmp_mota, d.dmp_icon, 'KS00000002'
  FROM (VALUES
          ('DMP0000001', 'DMP0000015'),
          ('DMP0000002', 'DMP0000016'),
          ('DMP0000003', 'DMP0000017')
       ) AS v(dmp_ma_cu, dmp_ma_moi)
  JOIN danhmucphong d ON d.dmp_ma = v.dmp_ma_cu
 WHERE d.ks_ma = 'KS0000001'
   AND NOT EXISTS (SELECT 1 FROM danhmucphong x WHERE x.dmp_ma = v.dmp_ma_moi);

UPDATE phong p
   SET dmp_ma = v.dmp_ma_moi
  FROM (VALUES
          ('DMP0000001', 'DMP0000015'),
          ('DMP0000002', 'DMP0000016'),
          ('DMP0000003', 'DMP0000017')
       ) AS v(dmp_ma_cu, dmp_ma_moi)
 WHERE p.dmp_ma = v.dmp_ma_cu
   AND EXISTS (
     SELECT 1
       FROM tang t
       JOIN khu k ON k.khu_ma = t.khu_ma
      WHERE t.tang_stt = p.tang_stt
        AND k.ks_ma = 'KS00000002'
   );

COMMIT;
