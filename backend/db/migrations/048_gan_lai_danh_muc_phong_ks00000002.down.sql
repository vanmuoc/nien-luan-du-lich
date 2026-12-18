-- 048_gan_lai_danh_muc_phong_ks00000002.down.sql
-- Hoàn nguyên 048_gan_lai_danh_muc_phong_ks00000002.sql: trả 32 phòng của KS00000002
-- về 3 danh mục cũ của KS0000001 rồi xoá 3 danh mục nhân bản DMP0000015..DMP0000017.
-- Chỉ là DML.
--
-- Chạy:
--   cd backend
--   node -e "const db=require('./src/config/db');const fs=require('fs');db.query(fs.readFileSync('db/migrations/048_gan_lai_danh_muc_phong_ks00000002.down.sql','utf8')).then(()=>console.log('048 down OK')).catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>db.pool.end())"
BEGIN;

UPDATE phong p
   SET dmp_ma = v.dmp_ma_cu
  FROM (VALUES
          ('DMP0000001', 'DMP0000015'),
          ('DMP0000002', 'DMP0000016'),
          ('DMP0000003', 'DMP0000017')
       ) AS v(dmp_ma_cu, dmp_ma_moi)
 WHERE p.dmp_ma = v.dmp_ma_moi
   AND EXISTS (
     SELECT 1
       FROM tang t
       JOIN khu k ON k.khu_ma = t.khu_ma
      WHERE t.tang_stt = p.tang_stt
        AND k.ks_ma = 'KS00000002'
   );

DELETE FROM danhmucphong
 WHERE dmp_ma IN ('DMP0000015', 'DMP0000016', 'DMP0000017');

COMMIT;
