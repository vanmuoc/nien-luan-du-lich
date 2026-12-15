-- 011_dichvutonngay.sql
-- Tồn (số suất còn lại) của dịch vụ khách sạn theo từng ngày (UC-KH-DATPHONG-02).
--
-- Quyết định 15/12/2026:
--   - Trần mỗi ngày đọc từ `dichvuks.dvks_soluotphucphutoidatrongngay`, **không** lưu lại
--     trong bảng này ⇒ chỉ những ngày đã phát sinh mới có dòng.
--   - **Không có dòng cho một ngày = còn đủ trần**. Nhờ vậy không phải seed trước 30 ngày
--     cho mọi dịch vụ.
--   - Khoá chính tự nhiên `(dvks_ma, dvtn_ngay)`: mỗi dịch vụ mỗi ngày đúng một dòng,
--     vừa là khoá vừa là index tra cứu (không cần mã `DVSD…`).
--   - Không có cột "đã dùng": `đã dùng = trần − còn lại`, tính lúc đọc.
--   - Không FK sang hoá đơn: đợt này **chỉ đọc**; luồng đặt phòng sau này mới trừ tồn.
--
-- Đợt này **chưa có API ghi**: chỉ đọc + nạp mẫu (`011_dichvutonngay_mau.sql`) để thấy
-- trạng thái "Hết chỗ".

BEGIN;

CREATE TABLE IF NOT EXISTS dichvutonngay (
  dvks_ma       varchar(10) NOT NULL
                  REFERENCES dichvuks(dvks_ma) ON UPDATE CASCADE ON DELETE CASCADE,
  dvtn_ngay     date        NOT NULL,
  dvtn_conlai   integer     NOT NULL CHECK (dvtn_conlai >= 0),
  dvtn_capnhat  timestamp   NOT NULL DEFAULT now(),
  CONSTRAINT dichvutonngay_pkey PRIMARY KEY (dvks_ma, dvtn_ngay)
);

COMMENT ON TABLE dichvutonngay IS
  'Số suất còn lại theo ngày của dịch vụ; thiếu dòng = còn đủ trần trong dichvuks.';
COMMENT ON COLUMN dichvutonngay.dvtn_conlai IS
  'Số suất còn lại của ngày; 0 = hết chỗ. Không vượt dvks_soluotphucphutoidatrongngay.';
COMMENT ON COLUMN dichvutonngay.dvtn_capnhat IS
  'Lần cập nhật gần nhất của dòng tồn (đối soát; không tham gia công thức tính tồn).';

-- Kiểm sau khi chạy:
--   \d dichvutonngay
--   SELECT dvks_ma, dvtn_ngay, dvtn_conlai FROM dichvutonngay ORDER BY dvks_ma, dvtn_ngay;

COMMIT;
