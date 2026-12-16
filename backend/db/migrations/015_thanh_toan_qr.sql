-- 015_thanh_toan_qr.sql
-- Thanh toán QR (VietQR) + webhook SePay cho đơn đặt phòng — UC-KH-THANHTOAN-01,
-- UC-KS-TAIKHOAN-02.
--
-- ⚠️ TÌNH TRẠNG: người dùng **đã chạy tay** các câu lệnh này trong CSDL dev ngày
-- 16/12/2026 (đã xác minh bằng script chỉ SELECT). File này để **lưu vết** trong repo.
-- Mọi khối đều có kiểm tra tồn tại nên chạy lại không đổi kết quả; vẫn nên chạy trong
-- transaction và kiểm bằng `_check-schema.js`.
--
-- Nội dung:
--   1. `hoadonkhachsan.hdks_phisan` (đổi tên từ `hdks_tongtienchieckhau`) + CHECK >= 0
--   2. Hai phương thức thanh toán PTTT01/PTTT02
--   3. `nganhang.nhg_bin` (mã BIN cho VietQR) + điền 10 ngân hàng
--   4. Bảng `thongtinnhantien_khachsan` (tài khoản nhận tiền + webhook secret mã hoá)
--   5. Bảng `thanhtoan_hdks` (giao dịch QR, chống trùng nội dung/giao dịch/đơn đã trả)
--   6. `hoadonkhachsan.hdks_trangthai_tt` + `hdks_hanthanhtoan` (giữ tồn 15 phút)
--   7. Bảng `webhook_sepay_log` (nhật ký + khoá chống trùng `whl_sepay_id`)
--   8. Trạng thái đơn TTD02 = Đã huỷ (dùng khi quá hạn thanh toán)

BEGIN;

-- ===== 1. Phí sàn trên hoá đơn =====
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = 'hoadonkhachsan'
       AND column_name = 'hdks_tongtienchieckhau'
  ) THEN
    ALTER TABLE hoadonkhachsan RENAME COLUMN hdks_tongtienchieckhau TO hdks_phisan;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = 'hoadonkhachsan'
       AND column_name = 'hdks_phisan'
  ) THEN
    ALTER TABLE hoadonkhachsan ADD COLUMN hdks_phisan numeric(15,2);
  END IF;
END $$;

UPDATE hoadonkhachsan SET hdks_phisan = 0 WHERE hdks_phisan IS NULL;

ALTER TABLE hoadonkhachsan ALTER COLUMN hdks_phisan SET DEFAULT 0;
ALTER TABLE hoadonkhachsan ALTER COLUMN hdks_phisan SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_hdks_phisan') THEN
    ALTER TABLE hoadonkhachsan
      ADD CONSTRAINT chk_hdks_phisan CHECK (hdks_phisan >= 0);
  END IF;
END $$;

-- ===== 2. Phương thức thanh toán =====
INSERT INTO phuongthucthanhtoan (pttt_ma, pttt_ten) VALUES
  ('PTTT01', 'Chuyển khoản / VietQR'),
  ('PTTT02', 'Tiền mặt tại khách sạn')
ON CONFLICT (pttt_ma) DO UPDATE SET pttt_ten = EXCLUDED.pptt_ten;

-- ===== 3. Mã BIN ngân hàng (VietQR) =====
ALTER TABLE nganhang ADD COLUMN IF NOT EXISTS nhg_bin varchar(6);

UPDATE nganhang n SET nhg_bin = v.bin
  FROM (VALUES
    ('Vietcombank', '970436'),
    ('MB Bank',    '970422'),
    ('Techcombank','970407'),
    ('ACB',        '970416'),
    ('BIDV',       '970418'),
    ('VietinBank', '970415'),
    ('Agribank',   '970405'),
    ('TPBank',     '970423'),
    ('VPBank',     '970432'),
    ('Sacombank',  '970403')
  ) AS v(ten, bin)
 WHERE n.nhg_ten = v.ten;

-- ===== 4. Tài khoản nhận tiền của khách sạn =====
CREATE TABLE IF NOT EXISTS thongtinnhantien_khachsan (
  ks_ma                         varchar(10)  NOT NULL,
  nhg_ma                        varchar(10)  NOT NULL,
  ttnt_ks_sotaikhoan            varchar(19)  NOT NULL,
  ttnt_ks_chutaikhoan           varchar(80),
  ttnt_ks_macdinh               boolean      NOT NULL DEFAULT false,
  -- webhook secret đã mã hoá AES-256-GCM (`v1.<iv>.<tag>.<cipher>`), KHÔNG lưu plaintext
  ttnt_ks_webhook_secret        varchar(255),
  ttnt_ks_webhook_secret_saved_at timestamp without time zone,
  CONSTRAINT thongtinnhantien_khachsan_pkey PRIMARY KEY (ks_ma, nhg_ma),
  CONSTRAINT thongtinnhantien_khachsan_ks_ma_fkey
    FOREIGN KEY (ks_ma) REFERENCES khachsan (ks_ma) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT thongtinnhantien_khachsan_nhg_ma_fkey
    FOREIGN KEY (nhg_ma) REFERENCES nganhang (nhg_ma) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_ttnt_ks_sotaikhoan CHECK (ttnt_ks_sotaikhoan ~ '^[0-9A-Za-z]{6,19}$')
);

-- Mỗi khách sạn chỉ 1 tài khoản nhận tiền mặc định
CREATE UNIQUE INDEX IF NOT EXISTS uq_ttnt_ks_macdinh
  ON thongtinnhantien_khachsan (ks_ma) WHERE ttnt_ks_macdinh;

CREATE INDEX IF NOT EXISTS idx_ttnt_ks_ks_ma
  ON thongtinnhantien_khachsan (ks_ma);

-- ===== 5. Giao dịch thanh toán QR =====
CREATE TABLE IF NOT EXISTS thanhtoan_hdks (
  tt_ma          varchar(10)  NOT NULL,
  hdks_ma        varchar(10)  NOT NULL,
  ks_ma          varchar(10)  NOT NULL,
  tt_nhg_ma      varchar(10)  NOT NULL,
  tt_sotaikhoan  varchar(19)  NOT NULL,
  tt_pttt_ma     varchar(10)  NOT NULL,
  tt_sotien      numeric(15,2) NOT NULL,
  tt_noidung     varchar(30)  NOT NULL,   -- "TT00000001 HD00000001" (ASCII, không dấu)
  tt_trangthai   varchar(20)  NOT NULL DEFAULT 'CHO_THANH_TOAN',
  tt_hethanluc   timestamp    NOT NULL,
  tt_thoidiemtt  timestamp,
  tt_ma_giaodich varchar(50),              -- id giao dịch SePay
  tt_congtt      varchar(20),              -- 'SEPAY'
  tt_taoluc      timestamp    NOT NULL DEFAULT now(),
  tt_raw         jsonb,                    -- payload webhook gốc (đối soát)
  CONSTRAINT thanhtoan_hdks_pkey PRIMARY KEY (tt_ma),
  CONSTRAINT thanhtoan_hdks_hdks_ma_fkey
    FOREIGN KEY (hdks_ma) REFERENCES hoadonkhachsan (hdks_ma) ON DELETE CASCADE,
  CONSTRAINT thanhtoan_hdks_ks_ma_tt_nhg_ma_fkey
    FOREIGN KEY (ks_ma, tt_nhg_ma) REFERENCES thongtinnhantien_khachsan (ks_ma, nhg_ma),
  CONSTRAINT thanhtoan_hdks_tt_pttt_ma_fkey
    FOREIGN KEY (tt_pttt_ma) REFERENCES phuongthucthanhtoan (pttt_ma),
  CONSTRAINT thanhtoan_hdks_tt_sotien_check CHECK (tt_sotien > 0),
  CONSTRAINT thanhtoan_hdks_tt_trangthai_check CHECK (tt_trangthai IN (
    'CHO_THANH_TOAN', 'DA_THANH_TOAN', 'HET_HAN', 'HUY', 'THIEU_TIEN'))
);

CREATE INDEX IF NOT EXISTS idx_tt_don ON thanhtoan_hdks (hdks_ma, tt_taoluc DESC);

-- Nội dung chuyển khoản duy nhất ⇒ webhook tra được đúng một giao dịch
CREATE UNIQUE INDEX IF NOT EXISTS uq_tt_noidung ON thanhtoan_hdks (tt_noidung);

-- Một id giao dịch SePay chỉ ứng với một dòng (chống cộng tiền hai lần)
CREATE UNIQUE INDEX IF NOT EXISTS uq_tt_giaodich
  ON thanhtoan_hdks (tt_ma_giaodich) WHERE tt_ma_giaodich IS NOT NULL;

-- Một đơn chỉ có tối đa một giao dịch ĐÃ THANH TOÁN
CREATE UNIQUE INDEX IF NOT EXISTS uq_tt_da_tt
  ON thanhtoan_hdks (hdks_ma) WHERE tt_trangthai = 'DA_THANH_TOAN';

-- ===== 6. Trạng thái tiền của hoá đơn =====
ALTER TABLE hoadonkhachsan
  ADD COLUMN IF NOT EXISTS hdks_trangthai_tt varchar(20),
  ADD COLUMN IF NOT EXISTS hdks_hanthanhtoan timestamp;

UPDATE hoadonkhachsan
   SET hdks_trangthai_tt = 'CHUA_THANH_TOAN'
 WHERE hdks_trangthai_tt IS NULL;

ALTER TABLE hoadonkhachsan ALTER COLUMN hdks_trangthai_tt SET DEFAULT 'CHUA_THANH_TOAN';
ALTER TABLE hoadonkhachsan ALTER COLUMN hdks_trangthai_tt SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_hdks_trangthai_tt') THEN
    ALTER TABLE hoadonkhachsan ADD CONSTRAINT chk_hdks_trangthai_tt
      CHECK (hdks_trangthai_tt IN ('CHUA_THANH_TOAN', 'DA_THANH_TOAN', 'HOAN_TIEN'));
  END IF;
END $$;

-- Quét đơn quá hạn giữ chỗ (chỉ đơn chưa trả tiền)
CREATE INDEX IF NOT EXISTS idx_hdks_cho_tt
  ON hoadonkhachsan (hdks_hanthanhtoan) WHERE hdks_trangthai_tt = 'CHUA_THANH_TOAN';

-- ===== 7. Nhật ký webhook =====
CREATE TABLE IF NOT EXISTS webhook_sepay_log (
  whl_id       bigserial    NOT NULL,
  whl_sepay_id bigint,                 -- `id` giao dịch SePay: UNIQUE để chống xử lý lặp
  whl_ks_ma    varchar(10),
  whl_nhg_ma   varchar(10),
  whl_noidung  text,
  whl_sotien   numeric(15,2),
  whl_ketqua   varchar(20)  NOT NULL,
  whl_body     jsonb        NOT NULL,
  whl_nhanluc  timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT webhook_sepay_log_pkey PRIMARY KEY (whl_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS webhook_sepay_log_whl_sepay_id_key
  ON webhook_sepay_log (whl_sepay_id);

-- ===== 8. Trạng thái đơn: Đã huỷ (do quá hạn thanh toán) =====
INSERT INTO trangthaidon (ttd_ma, ttd_ten) VALUES ('TTD02', 'Đã huỷ')
ON CONFLICT (ttd_ma) DO NOTHING;

COMMIT;
