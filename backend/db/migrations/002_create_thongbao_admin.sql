-- 002_create_thongbao_admin.sql
-- Thông báo do quản trị sàn gửi cho khách sạn (UC-ADM-THONGBAO-01, UC-KS-THONGBAO-01).
-- Chỉ thêm bảng mới, không sửa bảng cũ (BE-SQL-02, BE-SQL-03).
-- Bảng `thongbao_ks` cũ là chiều khác, giữ nguyên.

BEGIN;

-- 1) Phiếu thông báo do admin soạn (dùng chung cho nhiều khách sạn).
CREATE TABLE IF NOT EXISTS thongbao_admin (
  tba_ma varchar(10) NOT NULL,
  tba_tieude varchar(200) NOT NULL,
  tba_noidung text NOT NULL,
  tba_thoidiem timestamptz NOT NULL DEFAULT now(),
  stmdtl_ma varchar(10) NOT NULL,
  CONSTRAINT thongbao_admin_pkey PRIMARY KEY (tba_ma),
  CONSTRAINT thongbao_admin_stmdtl_ma_fkey
    FOREIGN KEY (stmdtl_ma) REFERENCES santhuongmaidientudulich (stmdtl_ma)
    ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_thongbao_admin_stmdtl_ma
  ON thongbao_admin (stmdtl_ma);
CREATE INDEX IF NOT EXISTS idx_thongbao_admin_thoidiem
  ON thongbao_admin (tba_thoidiem DESC);

-- 2) Bản ghi nhận của từng khách sạn (trạng thái đã đọc độc lập).
CREATE TABLE IF NOT EXISTS thongbao_admin_ks (
  tbaks_ma varchar(10) NOT NULL,
  tba_ma varchar(10) NOT NULL,
  ks_ma varchar(10) NOT NULL,
  tbaks_daxem boolean NOT NULL DEFAULT false,
  tbaks_thoidiemxem timestamptz,
  CONSTRAINT thongbao_admin_ks_pkey PRIMARY KEY (tbaks_ma),
  CONSTRAINT thongbao_admin_ks_tba_ks_unique UNIQUE (tba_ma, ks_ma),
  CONSTRAINT thongbao_admin_ks_tba_ma_fkey
    FOREIGN KEY (tba_ma) REFERENCES thongbao_admin (tba_ma)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT thongbao_admin_ks_ks_ma_fkey
    FOREIGN KEY (ks_ma) REFERENCES khachsan (ks_ma)
    ON UPDATE CASCADE ON DELETE CASCADE
);

-- Khoá duy nhất (tba_ma, ks_ma) đã phủ cột đầu; thêm index cho cột ks_ma (BE-SQL-04).
CREATE INDEX IF NOT EXISTS idx_thongbao_admin_ks_ks_ma
  ON thongbao_admin_ks (ks_ma);

-- 3) Nhiều hình của một thông báo.
CREATE TABLE IF NOT EXISTS thongbao_admin_hinhanh (
  tbah_ma varchar(10) NOT NULL,
  tbah_link text NOT NULL,
  tbah_mota text,
  tbah_sothutu integer,
  tba_ma varchar(10) NOT NULL,
  CONSTRAINT thongbao_admin_hinhanh_pkey PRIMARY KEY (tbah_ma),
  CONSTRAINT thongbao_admin_hinhanh_tba_ma_fkey
    FOREIGN KEY (tba_ma) REFERENCES thongbao_admin (tba_ma)
    ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_thongbao_admin_hinhanh_tba_ma
  ON thongbao_admin_hinhanh (tba_ma);

-- 4) Nhiều tệp đính kèm (PDF/DOCX/XLSX).
CREATE TABLE IF NOT EXISTS thongbao_admin_tepdinhkem (
  tbat_ma varchar(10) NOT NULL,
  tbat_ten text NOT NULL,
  tbat_link text NOT NULL,
  tbat_mime varchar(100),
  tbat_kichthuoc integer,
  tbat_thoidiem timestamptz NOT NULL DEFAULT now(),
  tba_ma varchar(10) NOT NULL,
  CONSTRAINT thongbao_admin_tepdinhkem_pkey PRIMARY KEY (tbat_ma),
  CONSTRAINT thongbao_admin_tepdinhkem_tba_ma_fkey
    FOREIGN KEY (tba_ma) REFERENCES thongbao_admin (tba_ma)
    ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_thongbao_admin_tepdinhkem_tba_ma
  ON thongbao_admin_tepdinhkem (tba_ma);

COMMIT;
