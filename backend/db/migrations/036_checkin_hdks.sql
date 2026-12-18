-- 036_checkin_hdks.sql
-- MỤC ĐÍCH: thêm bảng ghi **nhận phòng thực tế** theo từng suất phòng của đơn, để màn
-- "Lễ tân" trả lời đúng ba câu: phòng vật lý nào đang thực sự có khách, mỗi suất có bao
-- nhiêu khách thực tế, suất nào quá giờ chưa tới.
-- Hợp đồng: docs/YEU_CAU_KY_THUAT.md §7.19 CI-01..CI-12,
-- docs/use-cases/UC-KS-CHECKIN-01.md.
--
-- Bối cảnh: `phong_da_dat` (migration 029) đã biết **phòng vật lý** của từng suất
-- `(hdks_ma, pdd_donvi)` nhưng chưa có chỗ ghi khách đã tới hay chưa và tới mấy người.
-- Số khách **chỉ** ghi lúc nhận phòng (CI-03): biểu mẫu đặt phòng của khách không đổi.
--
-- Nội dung:
--   1. Bảng `checkin_hdks`: 1 dòng = 1 suất `(hdks_ma, pdd_donvi)` đã nhận phòng.
--      PK chặn nhận phòng hai lần cho cùng một suất.
--   2. FK `hdks_ma` -> `hoadonkhachsan` ON DELETE CASCADE: xoá đơn là hết dấu nhận phòng.
--      FK `cki_ks_ma` -> `khachsan` ON DELETE SET NULL: giữ dấu vết dù khách sạn bị xoá.
--   3. Index cho FK `cki_ks_ma` (BE-SQL-04) + index `(hdks_ma)` đã có từ PK.
--
-- AI KHÔNG tự chạy file này (DB-RO-03..05). Đổi cấu trúc bằng file `.down.sql`.
-- Lưu ý: file này CHỈ tạo 1 bảng + index; KHÔNG sửa `phong_da_dat`, `phong_ton_ngay`,
-- `hoadonkhachsan`, KHÔNG xoá/sửa đơn nào, KHÔNG backfill dữ liệu.
--
-- Chạy:  psql -d ThuongMaiDienTuDuLich -f backend/db/migrations/036_checkin_hdks.sql
-- Lùi:   psql -d ThuongMaiDienTuDuLich -f backend/db/migrations/036_checkin_hdks.down.sql

BEGIN;

CREATE TABLE IF NOT EXISTS checkin_hdks (
  hdks_ma      varchar(10) NOT NULL,
  pdd_donvi    smallint    NOT NULL,
  cki_luc      timestamp   NOT NULL DEFAULT now(),
  cki_so_khach integer     NOT NULL DEFAULT 1,
  cki_ghi_chu  text,
  cki_ks_ma    varchar(10),
  cki_capnhat  timestamp   NOT NULL DEFAULT now(),
  CONSTRAINT checkin_hdks_pkey PRIMARY KEY (hdks_ma, pdd_donvi),
  CONSTRAINT checkin_hdks_donvi_chk CHECK (pdd_donvi >= 1),
  CONSTRAINT checkin_hdks_so_khach_chk CHECK (cki_so_khach >= 1),
  CONSTRAINT checkin_hdks_hdks_ma_fkey
    FOREIGN KEY (hdks_ma) REFERENCES hoadonkhachsan (hdks_ma)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT checkin_hdks_ks_ma_fkey
    FOREIGN KEY (cki_ks_ma) REFERENCES khachsan (ks_ma)
    ON UPDATE CASCADE ON DELETE SET NULL
);

-- BE-SQL-04: FK phải có index. `hdks_ma` đã được PK phủ (cột đầu) nên chỉ cần `cki_ks_ma`.
CREATE INDEX IF NOT EXISTS idx_checkin_hdks_ks_ma
  ON checkin_hdks (cki_ks_ma);

COMMENT ON TABLE checkin_hdks IS
  'Nhận phòng THỰC TẾ theo suất (hdks_ma, pdd_donvi): khách đã tới lúc nào, mấy người, ghi chú; xoá khi huỷ nhận nhầm.';
COMMENT ON COLUMN checkin_hdks.pdd_donvi IS
  'Số thứ tự suất trong đơn - cùng nghĩa `phong_da_dat.pdd_donvi` (TON-06).';
COMMENT ON COLUMN checkin_hdks.cki_luc IS
  'Thời điểm lễ tân bấm nhận phòng, giờ server; KHÔNG phải giờ nhận phòng theo khung giờ (kg_checkin).';
COMMENT ON COLUMN checkin_hdks.cki_so_khach IS
  'Số khách thực tế của suất (>= 1); vượt `phong.phong_succhua` chỉ cảnh báo, không chặn (CI-09).';
COMMENT ON COLUMN checkin_hdks.cki_ghi_chu IS
  'Ghi chú chung của lần nhận phòng (áp cho mọi suất lưu cùng lượt).';
COMMENT ON COLUMN checkin_hdks.cki_ks_ma IS
  'Khách sạn ghi nhận (lấy từ token); NULL nếu khách sạn bị xoá.';
COMMENT ON COLUMN checkin_hdks.cki_capnhat IS
  'Lần cập nhật gần nhất của dòng (đối soát; không tham gia công thức nào).';

COMMIT;

-- ============================================================
-- KIỂM SAU KHI CHẠY (chạy tay, không tự động)
-- ============================================================
-- 1) Bảng + ràng buộc đã có (chờ 5 dòng):
--    SELECT conname FROM pg_constraint
--     WHERE conrelid = 'checkin_hdks'::regclass ORDER BY conname;
-- 2) Index cho FK khách sạn (chờ 1 dòng):
--    SELECT indexname FROM pg_indexes
--     WHERE tablename = 'checkin_hdks' ORDER BY indexname;
-- 3) Bảng mới còn rỗng (chờ 0):
--    SELECT count(*) FROM checkin_hdks;
