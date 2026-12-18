-- 038_du_lieu_kiem_thong_ke_danh_gia.sql
-- DỮ LIỆU KIỂM THỬ cho UC-KS-THONGKE-02 (không phải migration cấu trúc).
-- Chạy tay khi cần kiểm trang /hotel/thong-ke-danh-gia; dọn bằng file .down.sql.
-- Mọi dòng gắn nhãn '__KIEM_TK__' để xoá chính xác.

-- 1) Nhận xét phòng 5 sao (chưa phản hồi) - HD00000003
INSERT INTO danhgiaphong (hdks_ma, phong_ma, dgp_thoidiem, dgp_sao, dgp_noidung, dgp_phanhoi)
VALUES (
  'HD00000003',
  (SELECT phong_ma FROM chitiethd_phong WHERE hdks_ma = 'HD00000003' ORDER BY phong_ma LIMIT 1),
  NOW() - INTERVAL '1 day', 5, '__KIEM_TK__ phòng sạch, nhân viên thân thiện', NULL
);

-- 2) Nhận xét dịch vụ 4 sao (chưa phản hồi) - HD00000003
INSERT INTO danhgiadichvuks
  (hdks_ma, dvks_ma, dgdv_ks_thoidiem, dgdv_ks_sao, dgdv_ks_noidung, dgdv_ks_phanhoi)
VALUES (
  'HD00000003',
  (SELECT dvks_ma FROM chitiethd_dvks WHERE hdks_ma = 'HD00000003' ORDER BY dvks_ma LIMIT 1),
  NOW() - INTERVAL '1 day', 4, '__KIEM_TK__ dịch vụ ổn', NULL
);

-- 3) Tiêu chí vệ sinh 5 sao (chưa phản hồi) - HD00000003
INSERT INTO danhgiakhachsan
  (hdks_ma, dgks_loai, dgks_thoidiem, dgks_sao, dgks_noidung, dgks_phanhoi)
VALUES ('HD00000003', 'VESINH', NOW() - INTERVAL '1 day', 5, '__KIEM_TK__ vệ sinh tốt', NULL);

-- 4) Tiêu chí phục vụ 3 sao (đã phản hồi) - HD00000003
INSERT INTO danhgiakhachsan
  (hdks_ma, dgks_loai, dgks_thoidiem, dgks_sao, dgks_noidung, dgks_phanhoi, dgks_phanhoi_thoidiem)
VALUES ('HD00000003', 'PHUCVU', NOW() - INTERVAL '1 day', 3, '__KIEM_TK__ phục vụ chậm', '__KIEM_TK__ xin lỗi quý khách', NOW());

-- 5) Nhận xét phòng 4 sao (đã phản hồi) - HD00000004
INSERT INTO danhgiaphong
  (hdks_ma, phong_ma, dgp_thoidiem, dgp_sao, dgp_noidung, dgp_phanhoi, dgp_phanhoi_thoidiem)
VALUES (
  'HD00000004',
  (SELECT phong_ma FROM chitiethd_phong WHERE hdks_ma = 'HD00000004' ORDER BY phong_ma LIMIT 1),
  NOW() - INTERVAL '2 days', 4, '__KIEM_TK__ phòng ổn', '__KIEM_TK__ cảm ơn quý khách', NOW()
);

-- 6) Nhận xét phòng 1 sao (chưa phản hồi) - HD00000005
INSERT INTO danhgiaphong (hdks_ma, phong_ma, dgp_thoidiem, dgp_sao, dgp_noidung, dgp_phanhoi)
VALUES (
  'HD00000005',
  (SELECT phong_ma FROM chitiethd_phong WHERE hdks_ma = 'HD00000005' ORDER BY phong_ma LIMIT 1),
  NOW() - INTERVAL '3 days', 1, '__KIEM_TK__ phòng ồn', NULL
);

-- 7) Nhận xét dịch vụ 2 sao (chưa phản hồi) - HD00000005
INSERT INTO danhgiadichvuks
  (hdks_ma, dvks_ma, dgdv_ks_thoidiem, dgdv_ks_sao, dgdv_ks_noidung, dgdv_ks_phanhoi)
VALUES (
  'HD00000005',
  (SELECT dvks_ma FROM chitiethd_dvks WHERE hdks_ma = 'HD00000005' ORDER BY dvks_ma LIMIT 1),
  NOW() - INTERVAL '3 days', 2, '__KIEM_TK__ dịch vụ chậm', NULL
);

-- 8) Nhận xét phòng 5 sao (chưa phản hồi) - HD00000007 (đơn chưa thanh toán)
INSERT INTO danhgiaphong (hdks_ma, phong_ma, dgp_thoidiem, dgp_sao, dgp_noidung, dgp_phanhoi)
VALUES (
  'HD00000007',
  (SELECT phong_ma FROM chitiethd_phong WHERE hdks_ma = 'HD00000007' ORDER BY phong_ma LIMIT 1),
  NOW() - INTERVAL '4 days', 5, '__KIEM_TK__ đơn chưa thanh toán', NULL
);

-- 9) Tiêu chí vệ sinh 4 sao (chưa phản hồi) - HD00000007
INSERT INTO danhgiakhachsan
  (hdks_ma, dgks_loai, dgks_thoidiem, dgks_sao, dgks_noidung, dgks_phanhoi)
VALUES ('HD00000007', 'VESINH', NOW() - INTERVAL '4 days', 4, '__KIEM_TK__ vệ sinh tạm', NULL);
