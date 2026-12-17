-- 028_tao_bang_danh_gia_khach_san_va_hinhanh.sql
-- MỤC ĐÍCH: mở rộng chức năng đánh giá từ 2 mục (phòng, dịch vụ) thành **4 mục**
-- (phòng, dịch vụ, vệ sinh, phục vụ), thêm **ảnh tối đa 5/nhận xét** và **thời điểm
-- phản hồi** cho cả 4 loại. Hợp đồng: docs/YEU_CAU_KY_THUAT.md §7.15 DG-11..DG-18,
-- docs/use-cases/UC-KH-DANHGIA-02.md, UC-KH-DANHGIA-01.md, UC-KS-DANHGIA-02.md.
--
-- Nội dung:
--   1. Bảng `danhgiakhachsan` — mỗi đơn tối đa 1 nhận xét cho mỗi tiêu chí
--      (`dgks_loai` = VESINH | PHUCVU); PK (hdks_ma, dgks_loai) chặn trùng ở CSDL.
--   2. Hai cột thời điểm phản hồi cho 2 bảng đang chạy (cho phép NULL với dữ liệu cũ).
--   3. Ba bảng ảnh, FK tổng hợp trỏ đúng PK bảng nhận xét, ON DELETE CASCADE.
--
-- AI KHÔNG tự chạy file này (DB-RO-03..05). Dọn cấu trúc bằng file `.down.sql`.
-- Lưu ý: file này CHỈ đổi cấu trúc, không tạo/không xoá dữ liệu nghiệp vụ.

BEGIN;

-- 1) Đánh giá tiêu chí khách sạn: 1 dòng = 1 tiêu chí của 1 đơn.
CREATE TABLE danhgiakhachsan (
  hdks_ma               varchar(10) NOT NULL,
  dgks_loai             varchar(10) NOT NULL,
  dgks_thoidiem         timestamp   NOT NULL DEFAULT now(),
  dgks_sao              smallint    NOT NULL,
  dgks_noidung          text,
  dgks_phanhoi          text,
  dgks_phanhoi_thoidiem timestamp,
  CONSTRAINT danhgiakhachsan_pkey PRIMARY KEY (hdks_ma, dgks_loai),
  CONSTRAINT danhgiakhachsan_hdks_fkey
    FOREIGN KEY (hdks_ma) REFERENCES hoadonkhachsan (hdks_ma) ON DELETE CASCADE,
  CONSTRAINT danhgiakhachsan_loai_chk
    CHECK (dgks_loai IN ('VESINH', 'PHUCVU')),
  CONSTRAINT danhgiakhachsan_sao_chk
    CHECK (dgks_sao BETWEEN 1 AND 5),
  CONSTRAINT danhgiakhachsan_phanhoi_time_chk
    CHECK (dgks_phanhoi_thoidiem IS NULL OR dgks_phanhoi IS NOT NULL)
);

-- 2) Thời điểm phản hồi cho 2 bảng đánh giá đang chạy (DG-14).
ALTER TABLE danhgiaphong
  ADD COLUMN dgp_phanhoi_thoidiem timestamp;

ALTER TABLE danhgiaphong
  ADD CONSTRAINT danhgiaphong_phanhoi_time_chk
  CHECK (dgp_phanhoi_thoidiem IS NULL OR dgp_phanhoi IS NOT NULL);

ALTER TABLE danhgiadichvuks
  ADD COLUMN dgdv_ks_phanhoi_thoidiem timestamp;

ALTER TABLE danhgiadichvuks
  ADD CONSTRAINT danhgiadichvuks_phanhoi_time_chk
  CHECK (dgdv_ks_phanhoi_thoidiem IS NULL OR dgdv_ks_phanhoi IS NOT NULL);

-- 3) Ảnh của nhận xét phòng (FK tổng hợp tới PK danhgiaphong).
CREATE TABLE hinhanhdanhgiaphong (
  hinhdgp_ma      varchar(10) NOT NULL,
  hdks_ma         varchar(10) NOT NULL,
  phong_ma        varchar(10) NOT NULL,
  dgp_thoidiem    timestamp   NOT NULL,
  hinhdgp_link    text        NOT NULL,
  hinhdgp_mota    text,
  hinhdgp_sothutu integer     NOT NULL DEFAULT 0,
  CONSTRAINT hinhanhdanhgiaphong_pkey PRIMARY KEY (hinhdgp_ma),
  CONSTRAINT hinhanhdanhgiaphong_danhgia_fkey
    FOREIGN KEY (hdks_ma, phong_ma, dgp_thoidiem)
    REFERENCES danhgiaphong (hdks_ma, phong_ma, dgp_thoidiem) ON DELETE CASCADE
);

CREATE INDEX idx_hinhdg_phong_danhgia
  ON hinhanhdanhgiaphong (hdks_ma, phong_ma, dgp_thoidiem);

-- 3b) Ảnh của nhận xét dịch vụ (FK tổng hợp tới PK danhgiadichvuks).
CREATE TABLE hinhanhdanhgiadichvuks (
  hinhdgdv_ma        varchar(10) NOT NULL,
  hdks_ma            varchar(10) NOT NULL,
  dvks_ma            varchar(10) NOT NULL,
  dgdv_ks_thoidiem   timestamp   NOT NULL,
  hinhdgdv_link      text        NOT NULL,
  hinhdgdv_mota      text,
  hinhdgdv_sothutu   integer     NOT NULL DEFAULT 0,
  CONSTRAINT hinhanhdanhgiadichvuks_pkey PRIMARY KEY (hinhdgdv_ma),
  CONSTRAINT hinhanhdanhgiadichvuks_danhgia_fkey
    FOREIGN KEY (hdks_ma, dvks_ma, dgdv_ks_thoidiem)
    REFERENCES danhgiadichvuks (hdks_ma, dvks_ma, dgdv_ks_thoidiem) ON DELETE CASCADE
);

CREATE INDEX idx_hinhdg_dichvu_danhgia
  ON hinhanhdanhgiadichvuks (hdks_ma, dvks_ma, dgdv_ks_thoidiem);

-- 3c) Ảnh của nhận xét vệ sinh / phục vụ (FK tổng hợp tới PK danhgiakhachsan).
CREATE TABLE hinhanhdanhgiakhachsan (
  hinhdgks_ma      varchar(10) NOT NULL,
  hdks_ma          varchar(10) NOT NULL,
  dgks_loai        varchar(10) NOT NULL,
  hinhdgks_link    text        NOT NULL,
  hinhdgks_mota    text,
  hinhdgks_sothutu integer     NOT NULL DEFAULT 0,
  CONSTRAINT hinhanhdanhgiakhachsan_pkey PRIMARY KEY (hinhdgks_ma),
  CONSTRAINT hinhanhdanhgiakhachsan_danhgia_fkey
    FOREIGN KEY (hdks_ma, dgks_loai)
    REFERENCES danhgiakhachsan (hdks_ma, dgks_loai) ON DELETE CASCADE
);

CREATE INDEX idx_hinhdg_khachsan_danhgia
  ON hinhanhdanhgiakhachsan (hdks_ma, dgks_loai);

COMMIT;

-- Kiểm sau khi chạy (chạy tay, không tự động):
-- 1) Đủ 4 bảng mới:
-- SELECT table_name FROM information_schema.tables
--  WHERE table_schema = 'public'
--    AND table_name IN ('danhgiakhachsan', 'hinhanhdanhgiaphong',
--                       'hinhanhdanhgiadichvuks', 'hinhanhdanhgiakhachsan')
--  ORDER BY 1;                       -- kỳ vọng 4 dòng
--
-- 2) Đủ 2 cột thời điểm phản hồi:
-- SELECT table_name, column_name FROM information_schema.columns
--  WHERE table_schema = 'public'
--    AND column_name IN ('dgp_phanhoi_thoidiem', 'dgdv_ks_phanhoi_thoidiem')
--  ORDER BY 1;                       -- kỳ vọng 2 dòng
--
-- 3) Khoá chính + ràng buộc:
-- SELECT conrelid::regclass AS bang, conname, pg_get_constraintdef(oid)
--   FROM pg_constraint
--  WHERE conrelid IN ('danhgiakhachsan'::regclass,
--                     'hinhanhdanhgiaphong'::regclass,
--                     'hinhanhdanhgiadichvuks'::regclass,
--                     'hinhanhdanhgiakhachsan'::regclass)
--  ORDER BY 1, 2;
--
-- 4) Dữ liệu cũ không bị đổi:
-- SELECT count(*) AS so_nhan_xet_phong FROM danhgiaphong;
-- SELECT count(*) AS so_nhan_xet_dichvu FROM danhgiadichvuks;
-- SELECT count(*) AS so_da_phan_hoi FROM danhgiaphong WHERE dgp_phanhoi IS NOT NULL;
--   -- kỳ vọng 4 / 4 / 1 (dữ liệu kiểm thử ngày 16/12/2026), cột thời điểm = NULL.
