-- 001_create_dichvuks_khu.sql
-- Bổ sung bảng nối cho quan hệ n-n KHU – DICHVUKS mà CDM đã vẽ
-- ("Dịch vụ thuộc khu"), DB chưa có bảng nối (UC-KS-DICHVUKS-01).
-- Chỉ thêm bảng mới, không sửa bảng cũ (BE-SQL-02, BE-SQL-03).

BEGIN;

CREATE TABLE IF NOT EXISTS dichvuks_khu (
  dvks_ma varchar(10) NOT NULL,
  khu_ma varchar(10) NOT NULL,
  CONSTRAINT dichvuks_khu_pkey PRIMARY KEY (dvks_ma, khu_ma),
  CONSTRAINT dichvuks_khu_dvks_ma_fkey
    FOREIGN KEY (dvks_ma) REFERENCES dichvuks (dvks_ma)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT dichvuks_khu_khu_ma_fkey
    FOREIGN KEY (khu_ma) REFERENCES khu (khu_ma)
    ON UPDATE CASCADE ON DELETE CASCADE
);

-- BE-SQL-04: mọi FK phải có index. Khoá chính đã phủ cột đầu (dvks_ma).
CREATE INDEX IF NOT EXISTS idx_dichvuks_khu_khu_ma
  ON dichvuks_khu (khu_ma);

COMMIT;
