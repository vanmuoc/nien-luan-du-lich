-- 039_checkin_khach.sql
-- MỤC ĐÍCH: lưu **khách lưu trú thực tế** của từng suất phòng đã nhận, đủ thông tin
-- khai báo lưu trú: họ tên, loại + số giấy tờ, ngày sinh, giới tính, quốc tịch,
-- quê quán, thường trú.
-- Hợp đồng: docs/YEU_CAU_KY_THUAT.md §7.19 CI-21..CI-25,
-- docs/use-cases/UC-KS-CHECKIN-01.md.
--
-- Bối cảnh: `checkin_hdks` (migration 036) biết một suất `(hdks_ma, pdd_donvi)` đã nhận
-- phòng hay chưa và có mấy khách (`cki_so_khach`) nhưng **không** biết khách là ai.
-- Bảng này bổ sung đúng phần đó: 1 dòng = 1 khách của 1 suất.
--
-- Nội dung:
--   1. Bảng `checkin_khach`: PK `(hdks_ma, pdd_donvi, ckk_stt)` — thứ tự khai trong suất.
--   2. FK composite `(hdks_ma, pdd_donvi)` -> `checkin_hdks` ON DELETE CASCADE: huỷ nhận
--      phòng là khách của suất đó mất theo (CI-23), không để dữ liệu mồ côi.
--   3. UNIQUE `(hdks_ma, pdd_donvi, ckk_sogiayto)`: một suất không khai trùng số giấy tờ.
--   4. Index `idx_checkin_khach_sogiayto` cho tra cứu theo số giấy tờ (BE-SQL-04).
--
-- AI KHÔNG tự chạy file này (DB-RO-03..05). Đổi cấu trúc bằng file `.down.sql`.
-- Lưu ý: file này CHỈ tạo 1 bảng + index; KHÔNG sửa `checkin_hdks`, `phong_da_dat`,
-- `phong_ton_ngay`, `hoadonkhachsan`, KHÔNG xoá/sửa đơn nào, KHÔNG backfill dữ liệu.
-- Suất đã nhận phòng trước migration này hiện “Chưa khai báo khách” cho tới khi lễ tân
-- sửa lại danh sách khách (CI-25).
--
-- Chạy:  psql -d ThuongMaiDienTuDuLich -f backend/db/migrations/039_checkin_khach.sql
-- Lùi:   psql -d ThuongMaiDienTuDuLich -f backend/db/migrations/039_checkin_khach.down.sql

BEGIN;

CREATE TABLE IF NOT EXISTS checkin_khach (
  hdks_ma       varchar(10)  NOT NULL,
  pdd_donvi     smallint     NOT NULL,
  ckk_stt       smallint     NOT NULL,
  ckk_hoten     varchar(50)  NOT NULL,
  ckk_loaigiayto varchar(10) NOT NULL DEFAULT 'CCCD',
  ckk_sogiayto  varchar(20)  NOT NULL,
  ckk_ngaysinh  date         NOT NULL,
  ckk_gioitinh  varchar(10)  NOT NULL,
  ckk_quoctich  varchar(50)  NOT NULL DEFAULT 'Việt Nam',
  ckk_quequan   varchar(200) NOT NULL,
  ckk_thuongtru varchar(200) NOT NULL,
  ckk_capnhat   timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT checkin_khach_pkey PRIMARY KEY (hdks_ma, pdd_donvi, ckk_stt),
  CONSTRAINT checkin_khach_stt_chk CHECK (ckk_stt >= 1),
  CONSTRAINT checkin_khach_loaigiayto_chk
    CHECK (ckk_loaigiayto IN ('CCCD', 'HOCHIEU', 'KHAC')),
  CONSTRAINT checkin_khach_gioitinh_chk
    CHECK (ckk_gioitinh IN ('NAM', 'NU', 'KHAC')),
  CONSTRAINT checkin_khach_sogiayto_uk
    UNIQUE (hdks_ma, pdd_donvi, ckk_sogiayto),
  CONSTRAINT checkin_khach_suat_fkey
    FOREIGN KEY (hdks_ma, pdd_donvi) REFERENCES checkin_hdks (hdks_ma, pdd_donvi)
    ON UPDATE CASCADE ON DELETE CASCADE
);

-- BE-SQL-04: FK composite đã được PK phủ (cột đầu); thêm index tra theo số giấy tờ.
CREATE INDEX IF NOT EXISTS idx_checkin_khach_sogiayto
  ON checkin_khach (ckk_sogiayto);

COMMENT ON TABLE checkin_khach IS
  'Khách lưu trú THỰC TẾ của từng suất đã nhận phòng: 1 dòng = 1 khách; xoá theo suất khi huỷ nhận phòng.';
COMMENT ON COLUMN checkin_khach.pdd_donvi IS
  'Số thứ tự suất trong đơn - cùng nghĩa `phong_da_dat.pdd_donvi` (TON-06).';
COMMENT ON COLUMN checkin_khach.ckk_stt IS
  'Thứ tự khách trong suất (1..n), đánh lại mỗi lần lưu danh sách; khách đầu là người đại diện.';
COMMENT ON COLUMN checkin_khach.ckk_hoten IS
  'Họ tên khách lưu trú, tối đa 50 ký tự.';
COMMENT ON COLUMN checkin_khach.ckk_loaigiayto IS
  'Loại giấy tờ: CCCD | HOCHIEU | KHAC (CI-21).';
COMMENT ON COLUMN checkin_khach.ckk_sogiayto IS
  'Số giấy tờ; CCCD đúng 12 chữ số, hộ chiếu 6-12 chữ/số, khác 3-20 ký tự; không trùng trong một suất.';
COMMENT ON COLUMN checkin_khach.ckk_ngaysinh IS
  'Ngày sinh (chỉ ngày, không giờ).';
COMMENT ON COLUMN checkin_khach.ckk_gioitinh IS
  'Giới tính: NAM | NU | KHAC.';
COMMENT ON COLUMN checkin_khach.ckk_quoctich IS
  'Quốc tịch, mặc định "Việt Nam", tối đa 50 ký tự.';
COMMENT ON COLUMN checkin_khach.ckk_quequan IS
  'Quê quán (nhập tay), tối đa 200 ký tự.';
COMMENT ON COLUMN checkin_khach.ckk_thuongtru IS
  'Địa chỉ thường trú (nhập tay), tối đa 200 ký tự.';
COMMENT ON COLUMN checkin_khach.ckk_capnhat IS
  'Lần cập nhật gần nhất của dòng (đối soát; không tham gia công thức nào).';

COMMIT;

-- ============================================================
-- KIỂM SAU KHI CHẠY (chạy tay, không tự động)
-- ============================================================
-- 1) Bảng + ràng buộc đã có (chờ 6 dòng: pkey, 3 CHECK, 1 UNIQUE, 1 FK):
--    SELECT conname FROM pg_constraint
--     WHERE conrelid = 'checkin_khach'::regclass ORDER BY conname;
-- 2) Index (chờ 2 dòng: pkey + idx_checkin_khach_sogiayto):
--    SELECT indexname FROM pg_indexes
--     WHERE tablename = 'checkin_khach' ORDER BY indexname;
-- 3) Bảng mới còn rỗng (chờ 0):
--    SELECT count(*) FROM checkin_khach;
