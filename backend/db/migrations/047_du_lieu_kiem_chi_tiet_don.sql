-- 047_du_lieu_kiem_chi_tiet_don.sql
-- DỮ LIỆU KIỂM THỬ cho UC-KS-DONHANG-01 (không phải migration cấu trúc).
-- Chỉ chạy tay khi cần kiểm khối **Nhận xét của khách** ở `/hotel/dat-phong/HD00000002`
-- (đơn của KS0000001 — Vinpearl Resort Spa Nha Trang Bay). Dọn bằng file `.down.sql`.
--
-- Mỗi dòng gắn nhãn '__KIEM_CTD__' trong nội dung để file dọn xoá chính xác.
-- Thời điểm cố định '2026-12-17 09:15:00' để ảnh trỏ đúng khoá ngoại tổng hợp của
-- `danhgiaphong`. Chạy lại file này mà chưa dọn ⇒ lỗi trùng khoá chính (chạy `.down.sql` trước).
--
-- AI KHÔNG tự chạy file này trên dữ liệu thật khi chưa có yêu cầu (DB-RO-03..05).

BEGIN;

-- 1) Nhận xét **phòng** 5 sao, ĐÃ phản hồi + 1 ảnh (kiểm cả khối phản hồi và thư viện ảnh).
INSERT INTO danhgiaphong
  (hdks_ma, phong_ma, dgp_thoidiem, dgp_sao, dgp_noidung, dgp_phanhoi, dgp_phanhoi_thoidiem)
VALUES (
  'HD00000002',
  (SELECT phong_ma FROM chitiethd_phong WHERE hdks_ma = 'HD00000002' ORDER BY phong_ma LIMIT 1),
  TIMESTAMP '2026-12-17 09:15:00',
  5,
  '__KIEM_CTD__ Biệt thự rộng, view đồi rất đẹp, nhân viên đón tiếp chu đáo.',
  '__KIEM_CTD__ Cảm ơn anh/chị đã lưu trú, hẹn gặp lại mùa sau.',
  TIMESTAMP '2026-12-17 14:02:00'
);

INSERT INTO hinhanhdanhgiaphong
  (hinhdgp_ma, hdks_ma, phong_ma, dgp_thoidiem, hinhdgp_link, hinhdgp_mota, hinhdgp_sothutu)
VALUES (
  'HINHCTD001',
  'HD00000002',
  (SELECT phong_ma FROM chitiethd_phong WHERE hdks_ma = 'HD00000002' ORDER BY phong_ma LIMIT 1),
  TIMESTAMP '2026-12-17 09:15:00',
  '/uploads/hinhanh_khachsan/haks-560803da-8d04-4925-881b-15506cb85a9c.jpg',
  '__KIEM_CTD__ Ảnh phòng khách chụp',
  0
);

-- 2) Tiêu chí **vệ sinh** 4 sao, CHƯA phản hồi (kiểm nhánh "Chưa phản hồi").
INSERT INTO danhgiakhachsan
  (hdks_ma, dgks_loai, dgks_thoidiem, dgks_sao, dgks_noidung, dgks_phanhoi)
VALUES (
  'HD00000002', 'VESINH', TIMESTAMP '2026-12-17 09:20:00', 4,
  '__KIEM_CTD__ Sạch sẽ, chỉ hơi ẩm ở khu vực hồ bơi.', NULL
);

-- 3) Tiêu chí **phục vụ** 5 sao, CHƯA phản hồi.
INSERT INTO danhgiakhachsan
  (hdks_ma, dgks_loai, dgks_thoidiem, dgks_sao, dgks_noidung, dgks_phanhoi)
VALUES (
  'HD00000002', 'PHUCVU', TIMESTAMP '2026-12-17 09:22:00', 5,
  '__KIEM_CTD__ Lễ tân nhiệt tình, hỗ trợ giữ hành lý sau khi trả phòng.', NULL
);

COMMIT;
