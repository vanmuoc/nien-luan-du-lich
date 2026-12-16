-- 013_dat_phong.sql
-- CSDL cho đặt phòng + đặt dịch vụ trong cùng một đơn, trừ tồn theo (phòng, khung giờ, ngày),
-- để khách xem lại đơn trong trang tài khoản và khách sạn xem danh sách đơn.
-- UC dự kiến: UC-KH-DATPHONG-03, UC-KH-TAIKHOAN-03, UC-KS-DONHANG-01.
--
-- Quyết định 16/12/2026 (đã chốt với chủ dự án):
--   1. Tồn phòng theo ngày dùng bảng MỚI `phong_ton_ngay` và lưu **SỐ ĐÃ BÁN** (`ptn_daban`),
--      khác `dichvutonngay` (lưu số còn lại):
--          còn lại = GREATEST(trần − ptn_daban, 0)
--      ⇒ khách sạn tăng/giảm `gia_phong.so_luong` thì tồn tự đúng, không phải sửa tay số tồn.
--      **Thiếu dòng = chưa bán suất nào** của (phòng, khung giờ, ngày).
--   2. Trần tồn KHÔNG lưu lại trong bảng: đọc `gia_phong.so_luong` của dòng giá phủ đúng ngày
--      (chọn như `shared/utils/lichGiaCongKhai.js` → `chonGia`: `gp_ngaybatdau` lớn nhất,
--      hoà thì `gp_id` lớn nhất; không có dòng ⇒ trần 1).
--   3. Đơn dùng lại bảng `hoadonkhachsan`. Người đặt **bắt buộc có tài khoản** nên `kh_ma`
--      NOT NULL; vẫn lưu snapshot tên/SĐT/email lúc đặt để khách sửa hồ sơ sau này không làm
--      sai đơn cũ.
--   4. `pttt_ma` cho phép NULL: `phuongthucthanhtoan` đang rỗng và đơn online chưa thanh toán.
--   5. Khoá chính 2 bảng chi tiết thêm cột `ngay`: PK cũ
--      `(hdks_ma, phong_ma, kg_ma)` và `(hdks_ma, dvks_ma)` **chặn** việc đặt cùng phòng/dịch vụ
--      ở 2 ngày khác nhau — đúng thứ khách chọn trên UI (chip ngày + khung giờ).
--   6. Mỗi dòng chi tiết lưu **2 giá**: `_dongia` = giá khách trả (đã gồm phí sàn, GIA-01..08),
--      `_giathue` = giá khách sạn nhận ⇒ đối soát doanh thu/phí sàn không phải tính lại.
--   7. Trạng thái đơn ghi ở `chitiettrangthai_hdks`; đợt này chỉ dùng `TTD01 = Đã đặt`
--      (ghi cùng transaction với trừ tồn). "Hoàn thành khi khách đánh giá" để đợt sau —
--      `danhgiaphong` / `danhgiadichvuks` đã có `hdks_ma` nên **không phải đổi CSDL đơn nữa**.
--   8. Đợt này KHÔNG có huỷ đơn, KHÔNG hoàn tồn, KHÔNG nạp `phuongthucthanhtoan`,
--      KHÔNG đụng `chi_tiet_tt_phong` / `trang_thai_phong`.
--
-- Chạy sau `011_dichvutonngay.sql`. Chạy lại nhiều lần vẫn an toàn (idempotent).
--
-- Chạy:  psql -d ThuongMaiDienTuDuLich -f backend/db/migrations/013_dat_phong.sql
-- Lùi:   psql -d ThuongMaiDienTuDuLich -f backend/db/migrations/013_dat_phong.down.sql

BEGIN;

-- ============================================================
-- 1. Tồn phòng theo ngày (lưu SỐ ĐÃ BÁN)
-- ============================================================
CREATE TABLE IF NOT EXISTS phong_ton_ngay (
  phong_ma    varchar(10) NOT NULL,
  kg_ma       varchar(10) NOT NULL,
  ptn_ngay    date        NOT NULL,
  ptn_daban   integer     NOT NULL DEFAULT 0 CHECK (ptn_daban >= 0),
  ptn_capnhat timestamp   NOT NULL DEFAULT now(),
  CONSTRAINT phong_ton_ngay_pkey PRIMARY KEY (phong_ma, kg_ma, ptn_ngay),
  CONSTRAINT phong_ton_ngay_phong_ma_fkey
    FOREIGN KEY (phong_ma) REFERENCES phong (phong_ma)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT phong_ton_ngay_kg_ma_fkey
    FOREIGN KEY (kg_ma) REFERENCES phong_khung_gio (kg_ma)
    ON UPDATE CASCADE ON DELETE CASCADE
);

-- BE-SQL-04: FK phải có index. Khoá chính đã phủ cột đầu (phong_ma).
CREATE INDEX IF NOT EXISTS idx_phong_ton_ngay_kg_ma
  ON phong_ton_ngay (kg_ma);

COMMENT ON TABLE phong_ton_ngay IS
  'Số suất phòng ĐÃ BÁN theo (phòng, khung giờ, ngày); thiếu dòng = chưa bán suất nào.';
COMMENT ON COLUMN phong_ton_ngay.ptn_daban IS
  'Số phòng đã bán; còn lại = GREATEST(gia_phong.so_luong của dòng giá phủ ngày − ptn_daban, 0).';
COMMENT ON COLUMN phong_ton_ngay.ptn_capnhat IS
  'Lần cập nhật gần nhất của dòng tồn (đối soát; không tham gia công thức tính tồn).';

-- ============================================================
-- 2. Hoá đơn: gắn khách + snapshot liên hệ + tiền phòng; nới pttt_ma; mốc đặt
-- ============================================================
ALTER TABLE hoadonkhachsan
  ADD COLUMN IF NOT EXISTS kh_ma varchar(10) NOT NULL
    REFERENCES khachhang (kh_ma) ON UPDATE CASCADE ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS hdks_tenkhach      varchar(50),
  ADD COLUMN IF NOT EXISTS hdks_sdt           varchar(14),
  ADD COLUMN IF NOT EXISTS hdks_email         varchar(100),
  ADD COLUMN IF NOT EXISTS hdks_tongtienphong numeric,
  ALTER COLUMN pttt_ma DROP NOT NULL,
  ALTER COLUMN hdks_thoidiemlaphd SET DEFAULT now(),
  ALTER COLUMN hdks_thoidiemlaphd SET NOT NULL;

COMMENT ON COLUMN hoadonkhachsan.kh_ma IS
  'Khách đặt phòng (bắt buộc — đặt phòng phải đăng nhập). FK có index qua idx_hdks_kh.';
COMMENT ON COLUMN hoadonkhachsan.hdks_tenkhach IS
  'Snapshot tên khách lúc đặt; khách sửa hồ sơ sau này không làm đổi đơn cũ.';
COMMENT ON COLUMN hoadonkhachsan.hdks_sdt IS
  'Snapshot SĐT lúc đặt (liên hệ khách sạn ↔ khách).';
COMMENT ON COLUMN hoadonkhachsan.hdks_email IS
  'Snapshot email lúc đặt.';
COMMENT ON COLUMN hoadonkhachsan.hdks_tongtienphong IS
  'Tổng tiền phòng của đơn (hdks_tongtiendichvu đã có cho phân dịch vụ).';
COMMENT ON COLUMN hoadonkhachsan.pttt_ma IS
  'Phương thức thanh toán; NULL = đơn online chưa chọn/chưa thanh toán.';

-- ============================================================
-- 3. Chi tiết phòng: thêm ngày, số lượng, 2 giá; đổi khoá chính
-- ============================================================
ALTER TABLE chitiethd_phong
  ADD COLUMN IF NOT EXISTS cthd_phong_ngay    date    NOT NULL,
  ADD COLUMN IF NOT EXISTS cthd_phong_soluong integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS cthd_phong_dongia  numeric,
  ADD COLUMN IF NOT EXISTS cthd_phong_giathue numeric;

ALTER TABLE chitiethd_phong DROP CONSTRAINT IF EXISTS chk_cthd_phong_soluong;
ALTER TABLE chitiethd_phong
  ADD CONSTRAINT chk_cthd_phong_soluong CHECK (cthd_phong_soluong > 0);

-- Đổi PK: mỗi (đơn, phòng, khung giờ, ngày) đúng một dòng.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
      FROM pg_constraint
     WHERE conrelid = 'chitiethd_phong'::regclass
       AND contype  = 'p'
       AND pg_get_constraintdef(oid) LIKE '%cthd_phong_ngay%'
  ) THEN
    ALTER TABLE chitiethd_phong DROP CONSTRAINT IF EXISTS chitiethd_phong_pkey;
    ALTER TABLE chitiethd_phong
      ADD CONSTRAINT chitiethd_phong_pkey
      PRIMARY KEY (hdks_ma, phong_ma, kg_ma, cthd_phong_ngay);
  END IF;
END
$$;

COMMENT ON COLUMN chitiethd_phong.cthd_phong_ngay IS
  'Ngày thuê của dòng (chip ngày trên UI). Nằm trong khoá chính nên cùng phòng/khung giờ được đặt nhiều ngày.';
COMMENT ON COLUMN chitiethd_phong.cthd_phong_soluong IS
  'Số phòng của dòng; phong_thanhtien = cthd_phong_soluong × cthd_phong_dongia.';
COMMENT ON COLUMN chitiethd_phong.cthd_phong_dongia IS
  'Đơn giá KHÁCH TRẢ (đã gồm phí sàn — GIA-01..08).';
COMMENT ON COLUMN chitiethd_phong.cthd_phong_giathue IS
  'Đơn giá KHÁCH SẠN NHẬN (gia_phong.gp_giathue lúc đặt).';

-- ============================================================
-- 4. Chi tiết dịch vụ: thêm ngày, 2 giá; đổi khoá chính
-- ============================================================
ALTER TABLE chitiethd_dvks
  ADD COLUMN IF NOT EXISTS cthd_dvks_ngay    date NOT NULL,
  ADD COLUMN IF NOT EXISTS cthd_dvks_dongia  numeric,
  ADD COLUMN IF NOT EXISTS cthd_dvks_giathue numeric;

-- Đổi PK: mỗi (đơn, dịch vụ, ngày) đúng một dòng (cthd_dvks_soluong giữ số suất).
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
      FROM pg_constraint
     WHERE conrelid = 'chitiethd_dvks'::regclass
       AND contype  = 'p'
       AND pg_get_constraintdef(oid) LIKE '%cthd_dvks_ngay%'
  ) THEN
    ALTER TABLE chitiethd_dvks DROP CONSTRAINT IF EXISTS chitiethd_dvks_pkey;
    ALTER TABLE chitiethd_dvks
      ADD CONSTRAINT chitiethd_dvks_pkey
      PRIMARY KEY (hdks_ma, dvks_ma, cthd_dvks_ngay);
  END IF;
END
$$;

COMMENT ON COLUMN chitiethd_dvks.cthd_dvks_ngay IS
  'Ngày dùng dịch vụ; nằm trong khoá chính nên cùng dịch vụ được đặt nhiều ngày.';
COMMENT ON COLUMN chitiethd_dvks.cthd_dvks_dongia IS
  'Đơn giá KHÁCH TRẢ (đã gồm phí sàn — GIA-01..08).';
COMMENT ON COLUMN chitiethd_dvks.cthd_dvks_giathue IS
  'Đơn giá KHÁCH SẠN NHẬN (gia_dich_vu.gdv_gia lúc đặt).';

-- ============================================================
-- 5. Index cho danh sách đơn
-- ============================================================
-- Khách: đơn của tôi, mới nhất trước (đồng thời là index cho FK kh_ma — BE-SQL-04).
CREATE INDEX IF NOT EXISTS idx_hdks_kh
  ON hoadonkhachsan (kh_ma, hdks_thoidiemlaphd DESC);

-- Khách sạn: đơn của khách sạn, mới nhất trước (idx_hdks_ks_ma cũ chỉ phủ cột ks_ma).
CREATE INDEX IF NOT EXISTS idx_hdks_ks_thoidiem
  ON hoadonkhachsan (ks_ma, hdks_thoidiemlaphd DESC);

-- Đọc trạng thái hiện tại của một đơn (bảng lịch sử, cần mốc mới nhất trước).
CREATE INDEX IF NOT EXISTS idx_cttt_hdks_thoidiem
  ON chitiettrangthai_hdks (hdks_ma, cttt_hdks_thoidiem DESC);

-- ============================================================
-- 6. Trạng thái đơn: dòng TTD01 hiện là rác "ăđâ"
-- ============================================================
UPDATE trangthaidon
   SET ttd_ten  = 'Đã đặt',
       ttd_mota = 'Đơn khách vừa đặt, tồn phòng/dịch vụ đã trừ'
 WHERE ttd_ma = 'TTD01';

-- Kiểm sau khi chạy:
--   \d phong_ton_ngay
--   \d chitiethd_phong
--   \d chitiethd_dvks
--   SELECT conrelid::regclass AS bang, pg_get_constraintdef(oid) AS khoa_chinh
--     FROM pg_constraint
--    WHERE contype = 'p'
--      AND conrelid IN ('chitiethd_phong'::regclass, 'chitiethd_dvks'::regclass);
--   SELECT column_name, is_nullable
--     FROM information_schema.columns
--    WHERE table_name = 'hoadonkhachsan'
--      AND column_name IN ('kh_ma','pttt_ma','hdks_thoidiemlaphd','hdks_tenkhach','hdks_sdt','hdks_email','hdks_tongtienphong')
--    ORDER BY column_name;
--   SELECT ttd_ma, ttd_ten FROM trangthaidon ORDER BY ttd_ma;

COMMIT;
