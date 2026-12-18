-- 046_checkin_dvks.sql
-- MỤC ĐÍCH: ghi nhận **khách đã dùng dịch vụ** (spa, giặt ủi, fitness...) theo TỪNG LƯỢT
-- của dòng đặt dịch vụ, để màn Lễ tân trả lời đúng ba câu: hôm nay dịch vụ nào đã bán cho
-- đơn nào, khách đã dùng mấy lượt / còn mấy lượt, lượt nào quá giờ chưa tới.
-- Hợp đồng: docs/YEU_CAU_KY_THUAT.md §7.19 `DVCI-01..DVCI-10`,
-- docs/use-cases/UC-KS-CHECKINDV-01.md.
--
-- Bối cảnh: `chitiethd_dvks` (migration 013) chỉ lưu **dòng tiền** của dịch vụ
-- `(hdks_ma, dvks_ma, cthd_dvks_ngay, cthd_dvks_soluong)` — không có chỗ ghi khách đã tới
-- dùng hay chưa. Bảng này bổ sung đúng phần đó, đối xứng với `checkin_hdks` (036) của phòng.
--
-- Nội dung:
--   1. Bảng `checkin_dvks`: 1 dòng = 1 **lượt** của một dòng dịch vụ; `cdv_donvi` chạy
--      1..`chitiethd_dvks.cthd_dvks_soluong`. PK 4 cột chặn nhận trùng một lượt.
--   2. FK composite `(hdks_ma, dvks_ma, cdv_ngay)` -> `chitiethd_dvks (hdks_ma, dvks_ma,
--      cthd_dvks_ngay)` ON UPDATE CASCADE ON DELETE CASCADE: xoá đơn/dòng dịch vụ là dấu
--      nhận dịch vụ mất theo, không để dữ liệu mồ côi.
--   3. FK `cdv_ks_ma` -> `khachsan (ks_ma)` ON UPDATE CASCADE ON DELETE SET NULL: giữ dấu
--      vết dù khách sạn bị xoá (giống `checkin_hdks.cki_ks_ma`).
--   4. Index cho FK `cdv_ks_ma` (BE-SQL-04) + index `cthd_dvks_ngay` phục vụ danh sách
--      dịch vụ theo ngày của màn Lễ tân (bảng `chitiethd_dvks` chưa có index này).
--
-- KHÔNG đổi cột/bảng đang chạy: không sửa `chitiethd_dvks`, `dichvuks`, `dichvutonngay`,
-- `hoadonkhachsan`; không đổi tiền, không đổi tồn, không backfill dữ liệu.
-- AI KHÔNG tự chạy file này (DB-RO-03..05). Đổi cấu trúc bằng file `.down.sql`.
--
-- Chạy:  psql -d ThuongMaiDienTuDuLich -f backend/db/migrations/046_checkin_dvks.sql
-- Lùi:   psql -d ThuongMaiDienTuDuLich -f backend/db/migrations/046_checkin_dvks.down.sql

BEGIN;

CREATE TABLE IF NOT EXISTS checkin_dvks (
  hdks_ma      varchar(10) NOT NULL,
  dvks_ma      varchar(10) NOT NULL,
  cdv_ngay     date        NOT NULL,
  cdv_donvi    smallint    NOT NULL,
  cdv_luc      timestamp   NOT NULL DEFAULT now(),
  cdv_ghi_chu  text,
  cdv_ks_ma    varchar(10),
  cdv_capnhat  timestamp   NOT NULL DEFAULT now(),
  CONSTRAINT checkin_dvks_pkey PRIMARY KEY (hdks_ma, dvks_ma, cdv_ngay, cdv_donvi),
  CONSTRAINT checkin_dvks_donvi_chk CHECK (cdv_donvi >= 1),
  CONSTRAINT checkin_dvks_dong_fkey
    FOREIGN KEY (hdks_ma, dvks_ma, cdv_ngay)
    REFERENCES chitiethd_dvks (hdks_ma, dvks_ma, cthd_dvks_ngay)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT checkin_dvks_ks_ma_fkey
    FOREIGN KEY (cdv_ks_ma) REFERENCES khachsan (ks_ma)
    ON UPDATE CASCADE ON DELETE SET NULL
);

-- BE-SQL-04: FK `cdv_ks_ma` phải có index. FK composite đã được PK phủ (cột đầu).
CREATE INDEX IF NOT EXISTS idx_checkin_dvks_ks_ma
  ON checkin_dvks (cdv_ks_ma);

-- Danh sách dịch vụ theo ngày của màn Lễ tân lọc trên `chitiethd_dvks.cthd_dvks_ngay`.
CREATE INDEX IF NOT EXISTS idx_cthd_dvks_ngay
  ON chitiethd_dvks (cthd_dvks_ngay);

COMMENT ON TABLE checkin_dvks IS
  'Khách đã dùng THỰC TẾ từng lượt dịch vụ của đơn: 1 dòng = 1 lượt; xoá khi huỷ nhận nhầm.';
COMMENT ON COLUMN checkin_dvks.cdv_ngay IS
  'Ngày dùng dịch vụ - trùng `chitiethd_dvks.cthd_dvks_ngay` (nằm trong FK composite).';
COMMENT ON COLUMN checkin_dvks.cdv_donvi IS
  'Số thứ tự lượt trong dòng dịch vụ (1..cthd_dvks_soluong); PK chặn nhận trùng một lượt.';
COMMENT ON COLUMN checkin_dvks.cdv_luc IS
  'Thời điểm lễ tân bấm nhận dịch vụ, giờ server; KHÔNG phải giờ bắt đầu khung phục vụ.';
COMMENT ON COLUMN checkin_dvks.cdv_ghi_chu IS
  'Ghi chú của lần nhận lượt này (tối đa 500 ký tự sau trim).';
COMMENT ON COLUMN checkin_dvks.cdv_ks_ma IS
  'Khách sạn ghi nhận (lấy từ token); NULL nếu khách sạn bị xoá.';
COMMENT ON COLUMN checkin_dvks.cdv_capnhat IS
  'Lần cập nhật gần nhất của dòng (đối soát; không tham gia công thức nào).';

COMMIT;

-- ============================================================
-- KIỂM SAU KHI CHẠY (chạy tay, không tự động)
-- ============================================================
-- 1) Bảng + ràng buộc đã có (chờ 4 dòng: pkey, 1 CHECK, 2 FK):
--    SELECT conname FROM pg_constraint
--     WHERE conrelid = 'checkin_dvks'::regclass ORDER BY conname;
-- 2) Index (chờ 2 dòng: pkey + idx_checkin_dvks_ks_ma):
--    SELECT indexname FROM pg_indexes
--     WHERE tablename = 'checkin_dvks' ORDER BY indexname;
-- 3) Index ngày của bảng chi tiết dịch vụ (chờ 1 dòng: idx_cthd_dvks_ngay):
--    SELECT indexname FROM pg_indexes
--     WHERE tablename = 'chitiethd_dvks' AND indexname = 'idx_cthd_dvks_ngay';
-- 4) Bảng mới còn rỗng (chờ 0):
--    SELECT count(*) FROM checkin_dvks;
