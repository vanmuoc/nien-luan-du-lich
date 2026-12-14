-- 003_create_kien_nghi.sql
-- Kiến nghị của khách sạn gửi quản trị sàn và trao đổi nhiều lượt hai chiều
-- (UC-KS-KIENNGHI-01, UC-ADM-KIENNGHI-01).
-- Chỉ thêm bảng mới, không sửa bảng cũ (BE-SQL-02, BE-SQL-03).
-- Quy ước: mã varchar(10); thời gian timestamptz DEFAULT now() (BE-SQL-06);
-- mọi khóa ngoại có index (BE-SQL-04).

BEGIN;

-- 1) Trạng thái xử lý kiến nghị.
--    TTKN01 Chờ xử lý · TTKN02 Đang xử lý · TTKN03 Đã trả lời · TTKN04 Đã đóng
CREATE TABLE IF NOT EXISTS trang_thai_kien_nghi (
  ttkn_ma varchar(10) NOT NULL,
  ttkn_ten varchar(50) NOT NULL,
  CONSTRAINT trang_thai_kien_nghi_pkey PRIMARY KEY (ttkn_ma)
);

INSERT INTO trang_thai_kien_nghi (ttkn_ma, ttkn_ten) VALUES
  ('TTKN01', 'Chờ xử lý'),
  ('TTKN02', 'Đang xử lý'),
  ('TTKN03', 'Đã trả lời'),
  ('TTKN04', 'Đã đóng')
ON CONFLICT (ttkn_ma) DO NOTHING;

-- 2) Phiếu kiến nghị. Nội dung và tệp nằm ở bảng trao đổi bên dưới,
--    tin nhắn đầu tiên do khách sạn tạo cùng lúc với phiếu.
--    `kn_lanxem_ks` / `kn_lanxem_admin`: mốc thời điểm mỗi bên mở phiếu lần cuối,
--    dùng để đếm tin chưa đọc (không cần bảng đọc riêng khi chỉ có 1 tài khoản sàn).
CREATE TABLE IF NOT EXISTS kiennghi (
  kn_ma varchar(10) NOT NULL,
  kn_tieude varchar(200) NOT NULL,
  kn_thoidiem timestamptz NOT NULL DEFAULT now(),
  kn_capnhat timestamptz NOT NULL DEFAULT now(),
  kn_lanxem_ks timestamptz,
  kn_lanxem_admin timestamptz,
  ttkn_ma varchar(10) NOT NULL,
  ks_ma varchar(10) NOT NULL,
  CONSTRAINT kiennghi_pkey PRIMARY KEY (kn_ma),
  CONSTRAINT kiennghi_ttkn_ma_fkey
    FOREIGN KEY (ttkn_ma) REFERENCES trang_thai_kien_nghi (ttkn_ma)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT kiennghi_ks_ma_fkey
    FOREIGN KEY (ks_ma) REFERENCES khachsan (ks_ma)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT kiennghi_tieude_check
    CHECK (char_length(btrim(kn_tieude)) BETWEEN 5 AND 200)
);

-- Khách sạn xem danh sách của mình theo thời gian.
CREATE INDEX IF NOT EXISTS idx_kiennghi_ks_ma_thoidiem
  ON kiennghi (ks_ma, kn_thoidiem DESC);
-- Admin lọc danh sách theo trạng thái.
CREATE INDEX IF NOT EXISTS idx_kiennghi_ttkn_ma_thoidiem
  ON kiennghi (ttkn_ma, kn_thoidiem DESC);

-- 3) Tin nhắn trong phiếu: tin đầu tiên của khách sạn, các lượt trả lời của hai bên.
--    `kntd_nguoigui` quyết định cột nào bắt buộc có giá trị.
CREATE TABLE IF NOT EXISTS kiennghi_traodoi (
  kntd_ma varchar(10) NOT NULL,
  kntd_noidung text NOT NULL,
  kntd_thoidiem timestamptz NOT NULL DEFAULT now(),
  kntd_nguoigui varchar(10) NOT NULL,
  kn_ma varchar(10) NOT NULL,
  ks_ma varchar(10),
  stmdtl_ma varchar(10),
  CONSTRAINT kiennghi_traodoi_pkey PRIMARY KEY (kntd_ma),
  CONSTRAINT kiennghi_traodoi_kn_ma_fkey
    FOREIGN KEY (kn_ma) REFERENCES kiennghi (kn_ma)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT kiennghi_traodoi_ks_ma_fkey
    FOREIGN KEY (ks_ma) REFERENCES khachsan (ks_ma)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT kiennghi_traodoi_stmdtl_ma_fkey
    FOREIGN KEY (stmdtl_ma) REFERENCES santhuongmaidientudulich (stmdtl_ma)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT kiennghi_traodoi_nguoigui_check
    CHECK (kntd_nguoigui IN ('khachsan', 'admin')),
  CONSTRAINT kiennghi_traodoi_nguoi_gui_khop_check
    CHECK (
      (kntd_nguoigui = 'khachsan' AND ks_ma IS NOT NULL AND stmdtl_ma IS NULL)
      OR
      (kntd_nguoigui = 'admin' AND ks_ma IS NULL AND stmdtl_ma IS NOT NULL)
    ),
  CONSTRAINT kiennghi_traodoi_noidung_check
    CHECK (char_length(btrim(kntd_noidung)) BETWEEN 1 AND 5000)
);

-- Khoá (kn_ma, kntd_thoidiem) phủ cột đầu của khóa ngoại kn_ma và đúng thứ tự mở thread.
CREATE INDEX IF NOT EXISTS idx_kiennghi_traodoi_kn_ma_thoidiem
  ON kiennghi_traodoi (kn_ma, kntd_thoidiem);
-- Index cho hai khóa ngoại còn lại (BE-SQL-04).
CREATE INDEX IF NOT EXISTS idx_kiennghi_traodoi_ks_ma
  ON kiennghi_traodoi (ks_ma);
CREATE INDEX IF NOT EXISTS idx_kiennghi_traodoi_stmdtl_ma
  ON kiennghi_traodoi (stmdtl_ma);

-- 4) Nhiều ảnh của một tin nhắn.
CREATE TABLE IF NOT EXISTS kiennghi_hinhanh (
  knh_ma varchar(10) NOT NULL,
  knh_link text NOT NULL,
  knh_mota text,
  knh_sothutu integer,
  kntd_ma varchar(10) NOT NULL,
  CONSTRAINT kiennghi_hinhanh_pkey PRIMARY KEY (knh_ma),
  CONSTRAINT kiennghi_hinhanh_kntd_ma_fkey
    FOREIGN KEY (kntd_ma) REFERENCES kiennghi_traodoi (kntd_ma)
    ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_kiennghi_hinhanh_kntd_ma
  ON kiennghi_hinhanh (kntd_ma);

-- 5) Nhiều tệp đính kèm (PDF/DOCX/XLSX) của một tin nhắn.
CREATE TABLE IF NOT EXISTS kiennghi_tepdinhkem (
  knt_ma varchar(10) NOT NULL,
  knt_ten text NOT NULL,
  knt_link text NOT NULL,
  knt_mime varchar(100),
  knt_kichthuoc integer,
  knt_thoidiem timestamptz NOT NULL DEFAULT now(),
  kntd_ma varchar(10) NOT NULL,
  CONSTRAINT kiennghi_tepdinhkem_pkey PRIMARY KEY (knt_ma),
  CONSTRAINT kiennghi_tepdinhkem_kntd_ma_fkey
    FOREIGN KEY (kntd_ma) REFERENCES kiennghi_traodoi (kntd_ma)
    ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_kiennghi_tepdinhkem_kntd_ma
  ON kiennghi_tepdinhkem (kntd_ma);

COMMIT;
