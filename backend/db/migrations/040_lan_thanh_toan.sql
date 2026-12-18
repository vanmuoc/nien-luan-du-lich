-- 040_lan_thanh_toan.sql
-- MỤC ĐÍCH: thêm **sổ lần thanh toán** `lan_thanh_toan` — mỗi lần hệ thống đưa mã QR cho
-- khách là một dòng ở đây, giữ **mã `TT########` vĩnh viễn** kể cả khi đơn tạm bị xoá.
-- Hợp đồng: docs/YEU_CAU_KY_THUAT.md §7.21 `TT-01..TT-14`,
-- docs/use-cases/UC-KH-THANHTOAN-01.md, docs/use-cases/UC-KS-CHUYENTIENTRE-01.md.
--
-- Bối cảnh (chốt 18/12/2026):
--   - Giữ chỗ đúng **2 phút**; đóng hộp thoại QR là huỷ ngay; chưa trả tiền thì **không**
--     còn đơn nào ⇒ đơn tạm bị **xoá cứng** (`hoadonkhachsan` + `thanhtoan_hdks` theo FK
--     CASCADE).
--   - Xoá `thanhtoan_hdks` sẽ **giải phóng** mã `TT`; nếu mã được cấp lại cho đơn khác thì
--     khách chuyển tiền muộn theo nội dung cũ sẽ rơi vào đơn mới ⇒ sai người, sai tiền.
--     Vì vậy mã `TT` phải sinh từ bảng **không bao giờ xoá** là `lan_thanh_toan`
--     (`nextCodeWithLock(client, 'TT', 'lan_thanh_toan', 'ltt_ma', 8)`).
--   - Tiền về sau khi đơn tạm đã bị xoá/hết hạn: **không** tạo lại đơn, **không** đổi tồn
--     phòng; dòng `lan_thanh_toan` chuyển `TRA_TRE` để khách sạn thấy ở tab
--     **Chuyển tiền trễ** (`/hotel/chuyen-tien-tre`).
--
-- Nội dung:
--   1. Bảng `lan_thanh_toan` (`ltt_*`) + 5 index.
--   2. Backfill **toàn bộ** dòng `thanhtoan_hdks` hiện có ⇒ mã `TT` cũ được giữ chỗ, lần
--      cấp mã kế tiếp không trùng; trạng thái cũ được ánh xạ sang trạng thái sổ.
--   3. FK `thanhtoan_hdks.tt_ma → lan_thanh_toan.ltt_ma`: mọi giao dịch QR **bắt buộc**
--      có dòng sổ tương ứng (không thể sinh mã ngoài sổ).
--
-- ⚠️ AI KHÔNG tự chạy file này (DB-RO-03..05) — người dùng chạy và báo "đã chạy".
-- Lùi: backend/db/migrations/040_lan_thanh_toan.down.sql
--
-- Chạy:  psql -d ThuongMaiDienTuDuLich -f backend/db/migrations/040_lan_thanh_toan.sql
-- Lùi:   psql -d ThuongMaiDienTuDuLich -f backend/db/migrations/040_lan_thanh_toan.down.sql

BEGIN;

-- ============================================================
-- 1. Sổ lần thanh toán
-- ============================================================
-- Quy ước cột: tiền tố `ltt_` cho cột của sổ; `ks_ma`, `ltt_nhg_ma`, `hdks_ma` là khoá
-- tham chiếu (đọc theo tên bảng gốc như `thanhtoan_hdks`).
--
-- `hdks_ma` **cố ý không có FK**: đơn tạm bị xoá là chuyện bình thường, nhưng dòng sổ
-- phải còn để đối soát tiền về muộn (`TT-06`).
CREATE TABLE IF NOT EXISTS lan_thanh_toan (
  ltt_ma          varchar(10)   NOT NULL,  -- mã TT cấp cho khách, KHÔNG BAO GIỜ tái sử dụng
  ks_ma           varchar(10)   NOT NULL,  -- khách sạn nhận tiền
  ltt_nhg_ma      varchar(10)   NOT NULL,  -- ngân hàng nhận (snapshot theo lần cấp mã)
  ltt_sotaikhoan  varchar(19)   NOT NULL,  -- số tài khoản nhận (snapshot)
  hdks_ma         varchar(10),             -- đơn tạm giữ chỗ (NULL sau khi đơn bị xoá)
  ltt_sotien      numeric(15,2) NOT NULL,  -- số tiền phải chuyển
  ltt_noidung     varchar(30)   NOT NULL,  -- "<ltt_ma> <hdks_ma>" — nội dung khách phải ghi
  ltt_tenkhach    varchar(50),             -- snapshot để khách sạn đối soát
  ltt_sdt         varchar(14),
  ltt_mota        varchar(200),            -- mô tả đơn lúc giữ chỗ ("2 đêm · 20/12–22/12 · …")
  ltt_han         timestamp     NOT NULL,  -- hạn giữ chỗ = lúc tạo + 2 phút
  ltt_trangthai   varchar(20)   NOT NULL DEFAULT 'DANG_GIU',
  ltt_thoidiemtt  timestamp,               -- lúc tiền về (kể cả về muộn)
  ltt_sotiennhan  numeric(15,2),           -- số tiền thực nhận theo webhook
  ltt_sepay_id    bigint,                  -- id giao dịch SePay (chống cộng tiền hai lần)
  ltt_ghichu      varchar(500),            -- ghi chú của khách sạn khi xử lý tiền về muộn
  ltt_xulyluc     timestamptz,             -- lúc khách sạn đánh dấu đã hoàn tiền / bỏ qua
  ltt_taoluc      timestamptz   NOT NULL DEFAULT now(),
  CONSTRAINT lan_thanh_toan_pkey PRIMARY KEY (ltt_ma),
  CONSTRAINT lan_thanh_toan_ma_chk CHECK (ltt_ma ~ '^TT[0-9]{8}$'),
  CONSTRAINT lan_thanh_toan_noidung_chk CHECK (ltt_noidung LIKE ltt_ma || ' %'),
  CONSTRAINT lan_thanh_toan_sotien_chk CHECK (ltt_sotien > 0),
  CONSTRAINT lan_thanh_toan_sotiennhan_chk CHECK (ltt_sotiennhan IS NULL OR ltt_sotiennhan >= 0),
  CONSTRAINT lan_thanh_toan_trangthai_chk CHECK (ltt_trangthai IN (
    'DANG_GIU', 'DA_THANH_TOAN', 'DA_HUY', 'HET_HAN', 'TRA_TRE', 'DA_HOAN_TIEN', 'BO_QUA')),
  CONSTRAINT lan_thanh_toan_ks_ma_fkey
    FOREIGN KEY (ks_ma) REFERENCES khachsan (ks_ma)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT lan_thanh_toan_nhg_ma_fkey
    FOREIGN KEY (ltt_nhg_ma) REFERENCES nganhang (nhg_ma)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

-- Nội dung chuyển khoản là duy nhất trên toàn hệ thống ⇒ webhook tra được đúng một dòng.
CREATE UNIQUE INDEX IF NOT EXISTS uq_ltt_noidung ON lan_thanh_toan (ltt_noidung);

-- Một id giao dịch SePay chỉ ứng với một lần thanh toán (chống cộng tiền hai lần).
CREATE UNIQUE INDEX IF NOT EXISTS uq_ltt_sepay
  ON lan_thanh_toan (ltt_sepay_id) WHERE ltt_sepay_id IS NOT NULL;

-- Tab "Chuyển tiền trễ": lọc theo khách sạn + trạng thái, mới nhất trước.
CREATE INDEX IF NOT EXISTS idx_ltt_ks_trangthai
  ON lan_thanh_toan (ks_ma, ltt_trangthai, ltt_taoluc DESC);

-- Tra sổ theo đơn tạm (đối soát, BE-SQL-04: FK/cột nối phải có index).
CREATE INDEX IF NOT EXISTS idx_ltt_hdks
  ON lan_thanh_toan (hdks_ma) WHERE hdks_ma IS NOT NULL;

-- Quét dòng còn giữ chỗ quá hạn (lazy sweep).
CREATE INDEX IF NOT EXISTS idx_ltt_dang_giu
  ON lan_thanh_toan (ltt_han) WHERE ltt_trangthai = 'DANG_GIU';

COMMENT ON TABLE lan_thanh_toan IS
  'Sổ mỗi lần cấp mã QR thanh toán cho khách; giữ mã TT vĩnh viễn kể cả khi đơn tạm bị xoá (TT-01..TT-14).';
COMMENT ON COLUMN lan_thanh_toan.ltt_ma IS
  'Mã thanh toán TT######## — cấp từ bảng này để không bao giờ tái sử dụng (TT-01).';
COMMENT ON COLUMN lan_thanh_toan.hdks_ma IS
  'Đơn tạm giữ chỗ lúc cấp mã; NULL/đơn đã xoá là dấu hiệu tiền về muộn (TT-08).';
COMMENT ON COLUMN lan_thanh_toan.ltt_trangthai IS
  'DANG_GIU → DA_THANH_TOAN | DA_HUY | HET_HAN | TRA_TRE → DA_HOAN_TIEN | BO_QUA.';
COMMENT ON COLUMN lan_thanh_toan.ltt_ghichu IS
  'Ghi chú của khách sạn khi đánh dấu đã hoàn tiền / bỏ qua (TT-10).';

-- ============================================================
-- 2. Backfill các mã TT đã cấp
-- ============================================================
-- Ánh xạ trạng thái cũ: DA_THANH_TOAN ⇒ DA_THANH_TOAN; HUY ⇒ DA_HUY; HET_HAN ⇒ HET_HAN;
-- còn lại (CHO_THANH_TOAN, THIEU_TIEN) ⇒ DANG_GIU.
-- `tt_ma_giaodich` là varchar(50); chỉ ép bigint khi đúng là chữ số (dữ liệu cũ có thể chứa
-- mã tham chiếu không phải số).
INSERT INTO lan_thanh_toan (
  ltt_ma, ks_ma, ltt_nhg_ma, ltt_sotaikhoan, hdks_ma, ltt_sotien, ltt_noidung,
  ltt_tenkhach, ltt_sdt, ltt_han, ltt_trangthai, ltt_thoidiemtt, ltt_sotiennhan,
  ltt_sepay_id, ltt_taoluc
)
SELECT p.tt_ma,
       p.ks_ma,
       p.tt_nhg_ma,
       p.tt_sotaikhoan,
       p.hdks_ma,
       p.tt_sotien,
       p.tt_noidung,
       h.hdks_tenkhach,
       h.hdks_sdt,
       p.tt_hethanluc,
       CASE p.tt_trangthai
         WHEN 'DA_THANH_TOAN' THEN 'DA_THANH_TOAN'
         WHEN 'HUY'           THEN 'DA_HUY'
         WHEN 'HET_HAN'       THEN 'HET_HAN'
         ELSE 'DANG_GIU'
       END,
       p.tt_thoidiemtt,
       CASE WHEN p.tt_trangthai = 'DA_THANH_TOAN' THEN p.tt_sotien END,
       CASE WHEN p.tt_ma_giaodich ~ '^[0-9]+$' THEN p.tt_ma_giaodich::bigint END,
       p.tt_taoluc
  FROM thanhtoan_hdks p
  JOIN hoadonkhachsan h ON h.hdks_ma = p.hdks_ma
ON CONFLICT (ltt_ma) DO NOTHING;

-- ============================================================
-- 3. Mọi giao dịch QR phải có dòng sổ
-- ============================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'thanhtoan_hdks_tt_ma_ltt_fkey'
  ) THEN
    ALTER TABLE thanhtoan_hdks
      ADD CONSTRAINT thanhtoan_hdks_tt_ma_ltt_fkey
      FOREIGN KEY (tt_ma) REFERENCES lan_thanh_toan (ltt_ma)
      ON UPDATE CASCADE ON DELETE RESTRICT;
  END IF;
END $$;

COMMIT;

-- ============================================================
-- KIỂM SAU KHI CHẠY (chạy tay, không tự động)
-- ============================================================
-- 1) Bảng + ràng buộc đã có:
--    SELECT count(*) FROM information_schema.tables
--     WHERE table_schema = 'public' AND table_name = 'lan_thanh_toan';            -- 1
--    SELECT conname FROM pg_constraint
--     WHERE conrelid = 'lan_thanh_toan'::regclass ORDER BY conname;               -- 6 dòng
--    SELECT conname FROM pg_constraint
--     WHERE conname = 'thanhtoan_hdks_tt_ma_ltt_fkey';                            -- 1 dòng
-- 2) Backfill đủ, không sót mã nào:
--    SELECT (SELECT count(*) FROM thanhtoan_hdks) AS giao_dich,
--           (SELECT count(*) FROM lan_thanh_toan)  AS so_so;                      -- bằng nhau
--    SELECT p.tt_ma FROM thanhtoan_hdks p
--     WHERE NOT EXISTS (SELECT 1 FROM lan_thanh_toan l WHERE l.ltt_ma = p.tt_ma);
--                                                                                -- rỗng
-- 3) Mã kế tiếp KHÔNG trùng mã cũ (phải trả về số lớn hơn max hiện có):
--    SELECT COALESCE(MAX(SUBSTRING(ltt_ma FROM '\d+$')::int), 0) AS max_hien_tai
--      FROM lan_thanh_toan;
-- 4) Không có dòng sổ mồ côi do backfill sai khách sạn:
--    SELECT count(*) FROM lan_thanh_toan l
--     WHERE NOT EXISTS (SELECT 1 FROM khachsan k WHERE k.ks_ma = l.ks_ma);        -- 0
