-- ============================================================================
-- 009 — Thêm ảnh cho vài tiện nghi của P0000140 (KS00000002) để xem giao diện
-- ----------------------------------------------------------------------------
-- Vì sao cần: khối “Tiện nghi” ở trang chi tiết phòng chia hai tầng — tiện nghi **có ảnh**
--   hiện thẻ ảnh, tiện nghi **không ảnh** gộp thành chip. Dữ liệu hiện tại không phòng nào
--   trộn cả hai loại (P0000131/132 chỉ 1 tiện nghi có ảnh; P0000136/137/139/140 toàn tiện
--   nghi không ảnh), nên thêm ảnh cho 4 tiện nghi đang có của P0000140 để thấy cả hai tầng
--   trên cùng một phòng.
--
--   Ảnh dùng lại tệp đã có trong backend/public/uploads/tiennghi_phong/ — không tạo tệp mới,
--   không sửa ảnh của tiện nghi khác (TNP020 vẫn giữ ảnh cũ):
--     TNP016  Tủ lạnh nhỏ (Mini-bar)               ← tnp-2dcfe768-…jpg  (quầy + tủ mini-bar)
--     TNP017  Bàn làm việc & Đèn đọc sách          ← tnp-0f85290e-…jpg  (bàn + đèn + ghế)
--     TNP019  Rèm cửa chắn sáng                    ← tnp-e2cae597-…jpg  (rèm che cửa kính)
--     TNP015  Ấm siêu tốc & Bộ pha trà/cà phê      ← tnp-121c650f-…jpg  (khay trà trên bàn)
--
-- ⚠ AI KHÔNG chạy file này (DB-RO-01..07) — người dùng tự chạy rồi báo “đã chạy”.
--
-- Chạy:
--   psql -U postgres -d ThuongMaiDienTuDuLich -f backend/db/migrations/009_anh_tien_nghi_test.sql
--
-- Kiểm (kỳ vọng: 4 dòng, pha_anhchinh = true):
--   SELECT tp.tn_ma, tn.tn_ten, tp.pha_link, tp.pha_anhchinh
--     FROM tiennghi_phong tp
--     JOIN tien_nghi tn ON tn.tn_ma = tp.tn_ma
--    WHERE tp.phong_ma = 'P0000140' AND tp.pha_link IS NOT NULL
--    ORDER BY tp.tn_sothutu;
--
-- Hoàn tác (bỏ ảnh vừa thêm, giữ nguyên tiện nghi):
--   UPDATE tiennghi_phong
--      SET pha_link = NULL, pha_anhchinh = FALSE
--    WHERE phong_ma = 'P0000140'
--      AND pha_ma IN ('PHA4069557', 'PHA75A034F', 'PHADF2DF76', 'PHA9F8763D');
-- ============================================================================

BEGIN;

UPDATE tiennghi_phong
   SET pha_link = '/uploads/tiennghi_phong/tnp-2dcfe768-c628-444e-bde4-1183f84c1816.jpg',
       pha_anhchinh = TRUE
 WHERE phong_ma = 'P0000140'
   AND tn_ma = 'TNP016'
   AND pha_ma = 'PHA4069557';

UPDATE tiennghi_phong
   SET pha_link = '/uploads/tiennghi_phong/tnp-0f85290e-ced4-4c8d-ae7a-5c08c3828cdd.jpg',
       pha_anhchinh = TRUE
 WHERE phong_ma = 'P0000140'
   AND tn_ma = 'TNP017'
   AND pha_ma = 'PHA75A034F';

UPDATE tiennghi_phong
   SET pha_link = '/uploads/tiennghi_phong/tnp-e2cae597-9092-4842-a226-159804c8a518.jpg',
       pha_anhchinh = TRUE
 WHERE phong_ma = 'P0000140'
   AND tn_ma = 'TNP019'
   AND pha_ma = 'PHADF2DF76';

UPDATE tiennghi_phong
   SET pha_link = '/uploads/tiennghi_phong/tnp-121c650f-dd16-4726-b207-7a1044d1b7ae.jpg',
       pha_anhchinh = TRUE
 WHERE phong_ma = 'P0000140'
   AND tn_ma = 'TNP015'
   AND pha_ma = 'PHA9F8763D';

COMMIT;
