-- 017_phi_san_thu.sql
-- Sổ thu **phí sàn** theo kỳ tháng: sàn lập phiếu thu, khách sạn quét VietQR trả,
-- webhook SePay tự xác nhận — UC-ADM-PHISAN-01, UC-KS-PHISAN-01.
--
-- ⚠️ TÌNH TRẠNG: **chưa chạy**. AI chỉ soạn file, người dùng tự chạy (DB-RO-01..07).
-- Chạy trong transaction; mọi khối đều kiểm tra tồn tại nên chạy lại không đổi kết quả.
--
-- Nội dung:
--   1. `thongtinnhantien_stmdtdl`: chủ tài khoản, cờ mặc định, webhook secret (giống bên
--      khách sạn) để sàn nhận được webhook SePay.
--   2. Bảng `thanhtoan_phisan` — mỗi (khách sạn, kỳ) đúng **một** phiếu.
--   3. `hoadonkhachsan.hdks_ttps_ma` — mỗi đơn vào đúng một phiếu.
--   4. `webhook_sepay_log.whl_stmdtl_ma` — nhật ký webhook nhận tiền của sàn.
--
-- Lệnh chạy (người dùng, từ thư mục gốc repo):
--   psql -h localhost -p 5432 -U postgres -d ThuongMaiDienTuDuLich -f backend/db/migrations/017_phi_san_thu.sql
-- Gỡ (chỉ khi muốn huỷ tính năng — mất sổ phí sàn):
--   psql -h localhost -p 5432 -U postgres -d ThuongMaiDienTuDuLich -f backend/db/migrations/017_phi_san_thu.down.sql
-- Kiểm tra:
--   psql -h localhost -p 5432 -U postgres -d ThuongMaiDienTuDuLich -c "\d thanhtoan_phisan"
--   psql -h localhost -p 5432 -U postgres -d ThuongMaiDienTuDuLich -c "\d thongtinnhantien_stmdtdl"
--   psql -h localhost -p 5432 -U postgres -d ThuongMaiDienTuDuLich -c "SELECT column_name FROM information_schema.columns WHERE table_name='hoadonkhachsan' AND column_name='hdks_ttps_ma';"

BEGIN;

-- ===== 1. Tài khoản nhận phí của sàn =====
ALTER TABLE thongtinnhantien_stmdtdl
  ADD COLUMN IF NOT EXISTS ttnt_stmdtl_chutaikhoan varchar(80),
  ADD COLUMN IF NOT EXISTS ttnt_stmdtl_macdinh boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS ttnt_stmdtl_webhook_secret varchar(255),
  ADD COLUMN IF NOT EXISTS ttnt_stmdtl_webhook_secret_saved_at timestamp without time zone;

-- Mỗi sàn chỉ 1 tài khoản nhận phí mặc định
CREATE UNIQUE INDEX IF NOT EXISTS uq_ttnt_stmdtl_macdinh
  ON thongtinnhantien_stmdtdl (stmdtl_ma) WHERE ttnt_stmdtl_macdinh;

-- ===== 2. Phiếu thu phí sàn =====
CREATE TABLE IF NOT EXISTS thanhtoan_phisan (
  ttps_ma            varchar(10)  NOT NULL,   -- "PT00000001"
  stmdtl_ma          varchar(10)  NOT NULL,   -- sàn thu phí (sàn gốc ST00000002)
  ks_ma              varchar(10)  NOT NULL,
  ttps_ky            varchar(7)   NOT NULL,   -- "YYYY-MM"
  ttps_tungay        date         NOT NULL,
  ttps_denngay       date         NOT NULL,
  -- snapshot tài khoản nhận tiền tại lúc lập phiếu; có thể bù sau khi sàn cấu hình
  ttps_nhg_ma        varchar(10),
  ttps_sotaikhoan    varchar(15),
  ttps_chutaikhoan   varchar(80),
  ttps_sotien        numeric(15,2) NOT NULL,
  ttps_trangthai     varchar(20)  NOT NULL DEFAULT 'CHUA_THANH_TOAN',
  ttps_noidung       varchar(30),             -- "PT00000001 KS00000002"
  ttps_thoidiemtt    timestamp,
  ttps_ma_giaodich   varchar(50),             -- id giao dịch SePay
  ttps_congtt        varchar(20),             -- 'SEPAY'
  ttps_taoluc        timestamp    NOT NULL DEFAULT now(),
  ttps_raw           jsonb,                   -- payload webhook gốc (đối soát)
  CONSTRAINT thanhtoan_phisan_pkey PRIMARY KEY (ttps_ma),
  CONSTRAINT thanhtoan_phisan_stmdtl_ma_fkey
    FOREIGN KEY (stmdtl_ma) REFERENCES santhuongmaidientudulich (stmdtl_ma)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT thanhtoan_phisan_ks_ma_fkey
    FOREIGN KEY (ks_ma) REFERENCES khachsan (ks_ma)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT thanhtoan_phisan_nhg_ma_fkey
    FOREIGN KEY (ttps_nhg_ma) REFERENCES nganhang (nhg_ma)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_ttps_ky CHECK (ttps_ky ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  CONSTRAINT chk_ttps_sotien CHECK (ttps_sotien > 0),
  CONSTRAINT chk_ttps_trangthai CHECK (
    ttps_trangthai IN ('CHUA_THANH_TOAN', 'DA_THANH_TOAN'))
);

-- Mỗi khách sạn đúng một phiếu / kỳ (chống 2 request chốt song song)
CREATE UNIQUE INDEX IF NOT EXISTS uq_ttps_ks_ky
  ON thanhtoan_phisan (ks_ma, ttps_ky);

-- Nội dung chuyển khoản duy nhất ⇒ webhook tra được đúng một phiếu
CREATE UNIQUE INDEX IF NOT EXISTS uq_ttps_noidung
  ON thanhtoan_phisan (ttps_noidung) WHERE ttps_noidung IS NOT NULL;

-- Một id giao dịch SePay chỉ ứng với một phiếu
CREATE UNIQUE INDEX IF NOT EXISTS uq_ttps_giaodich
  ON thanhtoan_phisan (ttps_ma_giaodich) WHERE ttps_ma_giaodich IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_ttps_stmdtl
  ON thanhtoan_phisan (stmdtl_ma, ttps_ky DESC);
CREATE INDEX IF NOT EXISTS idx_ttps_ks
  ON thanhtoan_phisan (ks_ma, ttps_ky DESC);

-- ===== 3. Đơn đã thanh toán gắn vào phiếu =====
ALTER TABLE hoadonkhachsan
  ADD COLUMN IF NOT EXISTS hdks_ttps_ma varchar(10);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'hoadonkhachsan_hdks_ttps_ma_fkey'
  ) THEN
    ALTER TABLE hoadonkhachsan
      ADD CONSTRAINT hoadonkhachsan_hdks_ttps_ma_fkey
      FOREIGN KEY (hdks_ttps_ma) REFERENCES thanhtoan_phisan (ttps_ma)
      ON UPDATE CASCADE ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_hdks_ttps ON hoadonkhachsan (hdks_ttps_ma);

-- ===== 4. Nhật ký webhook: mã sàn nhận tiền =====
ALTER TABLE webhook_sepay_log
  ADD COLUMN IF NOT EXISTS whl_stmdtl_ma varchar(10);

CREATE INDEX IF NOT EXISTS idx_whl_stmdtl ON webhook_sepay_log (whl_stmdtl_ma);

COMMIT;
