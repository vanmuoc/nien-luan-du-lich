-- 029_phong_da_dat.sql
-- MỤC ĐÍCH: thêm bảng gán **phòng vật lý** cho từng suất phòng của đơn, để màn
-- "Tra cứu phòng trống" trả lời đúng câu "phòng AA.105, khung giờ 18:00–06:00, ngày
-- 16/12 đang bị đơn nào chiếm" và để hai đơn không thể cùng chiếm một phòng vật lý.
-- Hợp đồng: docs/YEU_CAU_KY_THUAT.md §7.16 TON-01..TON-20,
-- docs/use-cases/UC-KS-TRACUU-01.md.
--
-- Bối cảnh: đơn hiện chỉ trỏ `chitiethd_phong.phong_ma` = phòng **đại diện** của nhóm
-- (hoặc phòng độc lập) + `cthd_phong_soluong`; các phòng vật lý con không được gán nên
-- không biết khách ở đúng phòng nào. `phong_ton_ngay.ptn_daban` vẫn là nguồn duy nhất
-- của "đã bán" (TON-10) — bảng này chỉ là lớp chi tiết thêm.
--
-- Nội dung:
--   1. Bảng `phong_da_dat`: 1 dòng = 1 phòng vật lý × 1 khung giờ × 1 ngày của 1 đơn.
--      PK (phong_ma, kg_ma, pdd_ngay) chặn hai đơn cùng chiếm một ô.
--      UNIQUE (hdks_ma, pdd_donvi, kg_ma, pdd_ngay): mỗi "suất" (`pdd_donvi`) của đơn
--      đúng một phòng cho mỗi khung giờ/ngày.
--   2. Backfill đơn cũ còn hiệu lực (không có trạng thái mới nhất `TTD02`):
--      - phòng độc lập (`is_dai_dien IS NOT TRUE`, `nhom_phong_ma IS NULL`): gán chính nó;
--      - phòng đại diện: lấy phòng con theo `phong_so` cho đủ `cthd_phong_soluong`.
--      Backfill dùng `ON CONFLICT DO NOTHING` nên chạy lại nhiều lần vẫn an toàn.
--
-- AI KHÔNG tự chạy file này (DB-RO-03..05). Dọn cấu trúc bằng file `.down.sql`.
-- Lưu ý: file này CHỈ đổi cấu trúc + backfill dòng gán; KHÔNG sửa `phong_ton_ngay`,
-- KHÔNG sửa `gia_phong`, KHÔNG xoá đơn nào.
--
-- Chạy:  psql -d ThuongMaiDienTuDuLich -f backend/db/migrations/029_phong_da_dat.sql
-- Lùi:   psql -d ThuongMaiDienTuDuLich -f backend/db/migrations/029_phong_da_dat.down.sql

BEGIN;

-- ============================================================
-- 1. Bảng gán phòng vật lý
-- ============================================================
CREATE TABLE IF NOT EXISTS phong_da_dat (
  phong_ma    varchar(10) NOT NULL,
  kg_ma       varchar(10) NOT NULL,
  pdd_ngay    date        NOT NULL,
  hdks_ma     varchar(10) NOT NULL,
  pdd_donvi   smallint    NOT NULL,
  pdd_capnhat timestamp   NOT NULL DEFAULT now(),
  CONSTRAINT phong_da_dat_pkey PRIMARY KEY (phong_ma, kg_ma, pdd_ngay),
  CONSTRAINT phong_da_dat_donvi_uq UNIQUE (hdks_ma, pdd_donvi, kg_ma, pdd_ngay),
  CONSTRAINT phong_da_dat_donvi_chk CHECK (pdd_donvi >= 1),
  CONSTRAINT phong_da_dat_phong_ma_fkey
    FOREIGN KEY (phong_ma) REFERENCES phong (phong_ma)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT phong_da_dat_kg_ma_fkey
    FOREIGN KEY (kg_ma) REFERENCES phong_khung_gio (kg_ma)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT phong_da_dat_hdks_ma_fkey
    FOREIGN KEY (hdks_ma) REFERENCES hoadonkhachsan (hdks_ma)
    ON UPDATE CASCADE ON DELETE CASCADE
);

-- BE-SQL-04: FK phải có index. `phong_ma` đã phủ bởi PK, `hdks_ma` đã phủ bởi UNIQUE
-- (cột đầu) nên chỉ cần thêm index cho `kg_ma`.
CREATE INDEX IF NOT EXISTS idx_phong_da_dat_kg_ma
  ON phong_da_dat (kg_ma);

COMMENT ON TABLE phong_da_dat IS
  'Phòng VẬT LÝ đã bị chiếm theo (phòng, khung giờ, ngày) cho một suất của đơn; xoá khi huỷ đơn/quá hạn.';
COMMENT ON COLUMN phong_da_dat.phong_ma IS
  'Phòng vật lý (phong.is_dai_dien IS NOT TRUE): phòng con của nhóm hoặc phòng độc lập.';
COMMENT ON COLUMN phong_da_dat.pdd_ngay IS
  'Ngày nhận của khung giờ (khung qua đêm tính theo ngày nhận — TON-08).';
COMMENT ON COLUMN phong_da_dat.pdd_donvi IS
  'Số thứ tự suất trong một dòng chitiethd_phong (1..cthd_phong_soluong) — TON-06.';
COMMENT ON COLUMN phong_da_dat.pdd_capnhat IS
  'Lần ghi nhận gần nhất (đối soát; không tham gia công thức tính tồn).';

-- ============================================================
-- 2. Backfill đơn cũ còn hiệu lực
-- ============================================================
-- Đơn đã huỷ = trạng thái MỚI NHẤT trong `chitiettrangthai_hdks` là `TTD02`
-- (cùng cách đọc `LATEST_STATUS_JOIN` của datPhongModel.js).
-- 2.1) Phòng độc lập: chính nó là phòng vật lý, đơn vị 1.
WITH huy AS (
  SELECT ct.hdks_ma
    FROM chitiettrangthai_hdks ct
   WHERE ct.ttd_ma = 'TTD02'
     AND ct.cttt_hdks_thoidiem = (
           SELECT max(x.cttt_hdks_thoidiem)
             FROM chitiettrangthai_hdks x
            WHERE x.hdks_ma = ct.hdks_ma)
)
INSERT INTO phong_da_dat (phong_ma, kg_ma, pdd_ngay, hdks_ma, pdd_donvi)
SELECT c.phong_ma, c.kg_ma, c.cthd_phong_ngay, c.hdks_ma, 1
  FROM chitiethd_phong c
  JOIN phong b ON b.phong_ma = c.phong_ma
 WHERE b.is_dai_dien IS NOT TRUE
   AND c.cthd_phong_soluong = 1
   AND NOT EXISTS (SELECT 1 FROM huy h WHERE h.hdks_ma = c.hdks_ma)
ON CONFLICT DO NOTHING;

-- 2.2) Phòng đại diện: lấy phòng con theo `phong_so` cho đủ số suất của dòng đơn.
--      Thứ tự theo `phong_so` bảo đảm cùng một "suất" nhận cùng một phòng ở mọi ngày
--      (TON-04); runtime dùng quy tắc "lâu chưa dùng + kề" (TON-03) cho đơn mới.
WITH huy AS (
  SELECT ct.hdks_ma
    FROM chitiettrangthai_hdks ct
   WHERE ct.ttd_ma = 'TTD02'
     AND ct.cttt_hdks_thoidiem = (
           SELECT max(x.cttt_hdks_thoidiem)
             FROM chitiettrangthai_hdks x
            WHERE x.hdks_ma = ct.hdks_ma)
),
con AS (
  SELECT p.phong_ma,
         p.nhom_phong_ma,
         ROW_NUMBER() OVER (PARTITION BY p.nhom_phong_ma
                            ORDER BY p.phong_so NULLS LAST, p.phong_ma) AS thu_tu
    FROM phong p
   WHERE p.is_dai_dien IS NOT TRUE
     AND p.nhom_phong_ma IS NOT NULL
)
INSERT INTO phong_da_dat (phong_ma, kg_ma, pdd_ngay, hdks_ma, pdd_donvi)
SELECT con.phong_ma, c.kg_ma, c.cthd_phong_ngay, c.hdks_ma, con.thu_tu
  FROM chitiethd_phong c
  JOIN phong b ON b.phong_ma = c.phong_ma AND b.is_dai_dien IS TRUE
  JOIN con ON con.nhom_phong_ma = b.nhom_phong_ma
          AND con.thu_tu <= c.cthd_phong_soluong
 WHERE NOT EXISTS (SELECT 1 FROM huy h WHERE h.hdks_ma = c.hdks_ma)
ON CONFLICT DO NOTHING;

COMMIT;

-- ============================================================
-- KIỂM SAU KHI CHẠY (chạy tay, không tự động)
-- ============================================================
-- 1) Bảng + ràng buộc đã có:
--    SELECT count(*) FROM information_schema.tables
--     WHERE table_schema = 'public' AND table_name = 'phong_da_dat';            -- 1
--    SELECT conname FROM pg_constraint
--     WHERE conrelid = 'phong_da_dat'::regclass ORDER BY conname;               -- 6 dòng
-- 2) Số dòng gán phải bằng tổng suất của đơn còn hiệu lực:
--    SELECT (SELECT count(*) FROM phong_da_dat) AS da_gan,
--           (SELECT COALESCE(SUM(c.cthd_phong_soluong), 0)
--              FROM chitiethd_phong c
--             WHERE NOT EXISTS (
--                   SELECT 1 FROM chitiettrangthai_hdks ct
--                    WHERE ct.hdks_ma = c.hdks_ma AND ct.ttd_ma = 'TTD02'
--                      AND ct.cttt_hdks_thoidiem = (
--                          SELECT max(x.cttt_hdks_thoidiem)
--                            FROM chitiettrangthai_hdks x
--                           WHERE x.hdks_ma = c.hdks_ma))) AS phai_gan;
-- 3) Dòng đơn chưa gán đủ (phải rỗng; nếu không rỗng là do `cthd_phong_soluong > 1`
--    trên phòng độc lập hoặc đại diện không còn phòng con ⇒ cấu hình sai, rà tay):
--    SELECT c.hdks_ma, c.phong_ma, c.kg_ma, c.cthd_phong_ngay, c.cthd_phong_soluong,
--           (SELECT count(*) FROM phong_da_dat d
--             WHERE d.hdks_ma = c.hdks_ma AND d.kg_ma = c.kg_ma
--               AND d.pdd_ngay = c.cthd_phong_ngay) AS so_dong_gan
--      FROM chitiethd_phong c
--     WHERE (SELECT count(*) FROM phong_da_dat d
--             WHERE d.hdks_ma = c.hdks_ma AND d.kg_ma = c.kg_ma
--               AND d.pdd_ngay = c.cthd_phong_ngay) <> c.cthd_phong_soluong;
-- 4) Không có dòng gán nào trỏ phòng đại diện:
--    SELECT count(*) FROM phong_da_dat d
--      JOIN phong p ON p.phong_ma = d.phong_ma
--     WHERE p.is_dai_dien IS TRUE;                                            -- 0
