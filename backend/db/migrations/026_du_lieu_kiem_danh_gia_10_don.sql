-- 026_du_lieu_kiem_danh_gia_10_don.sql
-- MỤC ĐÍCH: dữ liệu KIỂM THỬ UC-KH-DANHGIA-01 — tạo 10 đơn **đã hoàn thành** của
-- khách `KH00000002` (Luu Van Muoc) tại `KS0000001`, đủ điều kiện đánh giá `DG-01`:
--   * `hdks_trangthai_tt = 'DA_THANH_TOAN'`
--   * ngày phòng `MAX(cthd_phong_ngay) < CURRENT_DATE`, ngày dịch vụ `< CURRENT_DATE`
--
--   HD00000003 … HD00000007  → 5 đơn để AI kiểm luồng gửi đánh giá
--   HD00000008 … HD00000012  → 5 đơn để người dùng tự kiểm trên giao diện
--   (phân biệt bằng `hdks_ghichu`: "KIỂM THỬ AI n" / "KIỂM THỬ BẠN n")
--
-- Mỗi đơn: 1 dòng phòng `KG00000001` (giá thuê 50.000 ⇒ khách trả 55.000) + 1 suất
-- `DVS0000001` Buffet sáng (250.000 ⇒ 275.000); phí sàn 10% = 30.000; tổng 330.000.
--
-- Không đụng tồn (`phong_ton_ngay`/`dichvutonngay`) vì đơn lùi về quá khứ;
-- `hdks_phisan_han = CURRENT_DATE + 15` để các đơn này **không** bị quét vào phiếu
-- phí sàn đang mở (`phieuThuPhiSanModel` chỉ lấy đơn có hạn ≤ hôm nay).
--
-- Dọn bằng `027_don_dep_kiem_danh_gia_10_don.sql`.

BEGIN;

INSERT INTO hoadonkhachsan
  (hdks_ma, hdks_thoidiemlaphd, hdks_ghichu, hdks_tongtienphong, hdks_tongtiendichvu,
   hdks_phisan, hdks_tongtienthanhtoan, ks_ma, pttt_ma, kh_ma, hdks_tenkhach, hdks_sdt,
   hdks_email, hdks_trangthai_tt, hdks_hanthanhtoan, hdks_phisan_han)
VALUES
  ('HD00000003', CURRENT_DATE - 9 + TIME '10:00', 'KIỂM THỬ AI 1',   55000, 275000, 30000, 330000, 'KS0000001', 'PTTT01', 'KH00000002', 'Luu Van Muoc', '0798239093', 'muocb230376@student.ctu.edu.vn', 'DA_THANH_TOAN', NULL, CURRENT_DATE + 15),
  ('HD00000004', CURRENT_DATE - 8 + TIME '10:00', 'KIỂM THỬ AI 2',   55000, 275000, 30000, 330000, 'KS0000001', 'PTTT01', 'KH00000002', 'Luu Van Muoc', '0798239093', 'muocb230376@student.ctu.edu.vn', 'DA_THANH_TOAN', NULL, CURRENT_DATE + 15),
  ('HD00000005', CURRENT_DATE - 7 + TIME '10:00', 'KIỂM THỬ AI 3',   55000, 275000, 30000, 330000, 'KS0000001', 'PTTT01', 'KH00000002', 'Luu Van Muoc', '0798239093', 'muocb230376@student.ctu.edu.vn', 'DA_THANH_TOAN', NULL, CURRENT_DATE + 15),
  ('HD00000006', CURRENT_DATE - 6 + TIME '10:00', 'KIỂM THỬ AI 4',   55000, 275000, 30000, 330000, 'KS0000001', 'PTTT01', 'KH00000002', 'Luu Van Muoc', '0798239093', 'muocb230376@student.ctu.edu.vn', 'DA_THANH_TOAN', NULL, CURRENT_DATE + 15),
  ('HD00000007', CURRENT_DATE - 5 + TIME '10:00', 'KIỂM THỬ AI 5',   55000, 275000, 30000, 330000, 'KS0000001', 'PTTT01', 'KH00000002', 'Luu Van Muoc', '0798239093', 'muocb230376@student.ctu.edu.vn', 'DA_THANH_TOAN', NULL, CURRENT_DATE + 15),
  ('HD00000008', CURRENT_DATE - 8 + TIME '10:00', 'KIỂM THỬ BẠN 1',  55000, 275000, 30000, 330000, 'KS0000001', 'PTTT01', 'KH00000002', 'Luu Van Muoc', '0798239093', 'muocb230376@student.ctu.edu.vn', 'DA_THANH_TOAN', NULL, CURRENT_DATE + 15),
  ('HD00000009', CURRENT_DATE - 7 + TIME '10:00', 'KIỂM THỬ BẠN 2',  55000, 275000, 30000, 330000, 'KS0000001', 'PTTT01', 'KH00000002', 'Luu Van Muoc', '0798239093', 'muocb230376@student.ctu.edu.vn', 'DA_THANH_TOAN', NULL, CURRENT_DATE + 15),
  ('HD00000010', CURRENT_DATE - 6 + TIME '10:00', 'KIỂM THỬ BẠN 3',  55000, 275000, 30000, 330000, 'KS0000001', 'PTTT01', 'KH00000002', 'Luu Van Muoc', '0798239093', 'muocb230376@student.ctu.edu.vn', 'DA_THANH_TOAN', NULL, CURRENT_DATE + 15),
  ('HD00000011', CURRENT_DATE - 5 + TIME '10:00', 'KIỂM THỬ BẠN 4',  55000, 275000, 30000, 330000, 'KS0000001', 'PTTT01', 'KH00000002', 'Luu Van Muoc', '0798239093', 'muocb230376@student.ctu.edu.vn', 'DA_THANH_TOAN', NULL, CURRENT_DATE + 15),
  ('HD00000012', CURRENT_DATE - 4 + TIME '10:00', 'KIỂM THỬ BẠN 5',  55000, 275000, 30000, 330000, 'KS0000001', 'PTTT01', 'KH00000002', 'Luu Van Muoc', '0798239093', 'muocb230376@student.ctu.edu.vn', 'DA_THANH_TOAN', NULL, CURRENT_DATE + 15);

-- Dòng phòng: ngày trả đã qua hẳn (CURRENT_DATE - 7 … -2).
INSERT INTO chitiethd_phong
  (hdks_ma, phong_ma, kg_ma, cthd_phong_ngay, cthd_phong_soluong,
   cthd_phong_dongia, cthd_phong_giathue, phong_thanhtien)
VALUES
  ('HD00000003', 'P0000131', 'KG00000001', CURRENT_DATE - 7, 1, 55000, 50000, 55000),
  ('HD00000004', 'P0000132', 'KG00000001', CURRENT_DATE - 6, 1, 55000, 50000, 55000),
  ('HD00000005', 'P0000133', 'KG00000001', CURRENT_DATE - 5, 1, 55000, 50000, 55000),
  ('HD00000006', 'P0000134', 'KG00000001', CURRENT_DATE - 4, 1, 55000, 50000, 55000),
  ('HD00000007', 'P0000135', 'KG00000001', CURRENT_DATE - 3, 1, 55000, 50000, 55000),
  ('HD00000008', 'P0000131', 'KG00000001', CURRENT_DATE - 6, 1, 55000, 50000, 55000),
  ('HD00000009', 'P0000132', 'KG00000001', CURRENT_DATE - 5, 1, 55000, 50000, 55000),
  ('HD00000010', 'P0000133', 'KG00000001', CURRENT_DATE - 4, 1, 55000, 50000, 55000),
  ('HD00000011', 'P0000134', 'KG00000001', CURRENT_DATE - 3, 1, 55000, 50000, 55000),
  ('HD00000012', 'P0000135', 'KG00000001', CURRENT_DATE - 2, 1, 55000, 50000, 55000);

-- Dòng dịch vụ (Buffet sáng) — ngày dùng cũng đã qua.
INSERT INTO chitiethd_dvks
  (hdks_ma, dvks_ma, cthd_dvks_ngay, cthd_dvks_soluong,
   cthd_dvks_dongia, cthd_dvks_giathue, cthd_dvks_thanhtien)
VALUES
  ('HD00000003', 'DVS0000001', CURRENT_DATE - 8, 1, 275000, 250000, 275000),
  ('HD00000004', 'DVS0000001', CURRENT_DATE - 7, 1, 275000, 250000, 275000),
  ('HD00000005', 'DVS0000001', CURRENT_DATE - 6, 1, 275000, 250000, 275000),
  ('HD00000006', 'DVS0000001', CURRENT_DATE - 5, 1, 275000, 250000, 275000),
  ('HD00000007', 'DVS0000001', CURRENT_DATE - 4, 1, 275000, 250000, 275000),
  ('HD00000008', 'DVS0000001', CURRENT_DATE - 7, 1, 275000, 250000, 275000),
  ('HD00000009', 'DVS0000001', CURRENT_DATE - 6, 1, 275000, 250000, 275000),
  ('HD00000010', 'DVS0000001', CURRENT_DATE - 5, 1, 275000, 250000, 275000),
  ('HD00000011', 'DVS0000001', CURRENT_DATE - 4, 1, 275000, 250000, 275000),
  ('HD00000012', 'DVS0000001', CURRENT_DATE - 3, 1, 275000, 250000, 275000);

-- Lịch sử trạng thái: mỗi đơn một dòng "Đã đặt" đúng lúc lập đơn.
INSERT INTO chitiettrangthai_hdks (cttt_hdks_thoidiem, cttt_hdks_ghichu, hdks_ma, ttd_ma)
VALUES
  (CURRENT_DATE - 9 + TIME '10:00', 'Khách đặt trực tuyến', 'HD00000003', 'TTD01'),
  (CURRENT_DATE - 8 + TIME '10:00', 'Khách đặt trực tuyến', 'HD00000004', 'TTD01'),
  (CURRENT_DATE - 7 + TIME '10:00', 'Khách đặt trực tuyến', 'HD00000005', 'TTD01'),
  (CURRENT_DATE - 6 + TIME '10:00', 'Khách đặt trực tuyến', 'HD00000006', 'TTD01'),
  (CURRENT_DATE - 5 + TIME '10:00', 'Khách đặt trực tuyến', 'HD00000007', 'TTD01'),
  (CURRENT_DATE - 8 + TIME '10:00', 'Khách đặt trực tuyến', 'HD00000008', 'TTD01'),
  (CURRENT_DATE - 7 + TIME '10:00', 'Khách đặt trực tuyến', 'HD00000009', 'TTD01'),
  (CURRENT_DATE - 6 + TIME '10:00', 'Khách đặt trực tuyến', 'HD00000010', 'TTD01'),
  (CURRENT_DATE - 5 + TIME '10:00', 'Khách đặt trực tuyến', 'HD00000011', 'TTD01'),
  (CURRENT_DATE - 4 + TIME '10:00', 'Khách đặt trực tuyến', 'HD00000012', 'TTD01');

-- Giao dịch đã thanh toán (mô phỏng webhook SePay của môi trường dev).
INSERT INTO thanhtoan_hdks
  (tt_ma, hdks_ma, ks_ma, tt_nhg_ma, tt_sotaikhoan, tt_pttt_ma, tt_sotien, tt_noidung,
   tt_trangthai, tt_hethanluc, tt_thoidiemtt, tt_ma_giaodich, tt_congtt, tt_taoluc)
VALUES
  ('TT00000003', 'HD00000003', 'KS0000001', 'NHG10', '0798239093', 'PTTT01', 330000, 'TT00000003 HD00000003', 'DA_THANH_TOAN', CURRENT_DATE - 9 + TIME '10:15', CURRENT_DATE - 9 + TIME '10:05', 'KIEMTHU-03', 'KIEMTHU', CURRENT_DATE - 9 + TIME '10:00'),
  ('TT00000004', 'HD00000004', 'KS0000001', 'NHG10', '0798239093', 'PTTT01', 330000, 'TT00000004 HD00000004', 'DA_THANH_TOAN', CURRENT_DATE - 8 + TIME '10:15', CURRENT_DATE - 8 + TIME '10:05', 'KIEMTHU-04', 'KIEMTHU', CURRENT_DATE - 8 + TIME '10:00'),
  ('TT00000005', 'HD00000005', 'KS0000001', 'NHG10', '0798239093', 'PTTT01', 330000, 'TT00000005 HD00000005', 'DA_THANH_TOAN', CURRENT_DATE - 7 + TIME '10:15', CURRENT_DATE - 7 + TIME '10:05', 'KIEMTHU-05', 'KIEMTHU', CURRENT_DATE - 7 + TIME '10:00'),
  ('TT00000006', 'HD00000006', 'KS0000001', 'NHG10', '0798239093', 'PTTT01', 330000, 'TT00000006 HD00000006', 'DA_THANH_TOAN', CURRENT_DATE - 6 + TIME '10:15', CURRENT_DATE - 6 + TIME '10:05', 'KIEMTHU-06', 'KIEMTHU', CURRENT_DATE - 6 + TIME '10:00'),
  ('TT00000007', 'HD00000007', 'KS0000001', 'NHG10', '0798239093', 'PTTT01', 330000, 'TT00000007 HD00000007', 'DA_THANH_TOAN', CURRENT_DATE - 5 + TIME '10:15', CURRENT_DATE - 5 + TIME '10:05', 'KIEMTHU-07', 'KIEMTHU', CURRENT_DATE - 5 + TIME '10:00'),
  ('TT00000008', 'HD00000008', 'KS0000001', 'NHG10', '0798239093', 'PTTT01', 330000, 'TT00000008 HD00000008', 'DA_THANH_TOAN', CURRENT_DATE - 8 + TIME '10:15', CURRENT_DATE - 8 + TIME '10:05', 'KIEMTHU-08', 'KIEMTHU', CURRENT_DATE - 8 + TIME '10:00'),
  ('TT00000009', 'HD00000009', 'KS0000001', 'NHG10', '0798239093', 'PTTT01', 330000, 'TT00000009 HD00000009', 'DA_THANH_TOAN', CURRENT_DATE - 7 + TIME '10:15', CURRENT_DATE - 7 + TIME '10:05', 'KIEMTHU-09', 'KIEMTHU', CURRENT_DATE - 7 + TIME '10:00'),
  ('TT00000010', 'HD00000010', 'KS0000001', 'NHG10', '0798239093', 'PTTT01', 330000, 'TT00000010 HD00000010', 'DA_THANH_TOAN', CURRENT_DATE - 6 + TIME '10:15', CURRENT_DATE - 6 + TIME '10:05', 'KIEMTHU-10', 'KIEMTHU', CURRENT_DATE - 6 + TIME '10:00'),
  ('TT00000011', 'HD00000011', 'KS0000001', 'NHG10', '0798239093', 'PTTT01', 330000, 'TT00000011 HD00000011', 'DA_THANH_TOAN', CURRENT_DATE - 5 + TIME '10:15', CURRENT_DATE - 5 + TIME '10:05', 'KIEMTHU-11', 'KIEMTHU', CURRENT_DATE - 5 + TIME '10:00'),
  ('TT00000012', 'HD00000012', 'KS0000001', 'NHG10', '0798239093', 'PTTT01', 330000, 'TT00000012 HD00000012', 'DA_THANH_TOAN', CURRENT_DATE - 4 + TIME '10:15', CURRENT_DATE - 4 + TIME '10:05', 'KIEMTHU-12', 'KIEMTHU', CURRENT_DATE - 4 + TIME '10:00');

COMMIT;

-- Kiểm: 10 đơn đã thanh toán, mọi ngày phòng/dịch vụ đều < CURRENT_DATE.
-- SELECT h.hdks_ma, h.hdks_ghichu, h.hdks_trangthai_tt,
--        max(c.cthd_phong_ngay) AS ngay_phong, max(v.cthd_dvks_ngay) AS ngay_dv
--   FROM hoadonkhachsan h
--   JOIN chitiethd_phong c ON c.hdks_ma = h.hdks_ma
--   JOIN chitiethd_dvks v ON v.hdks_ma = h.hdks_ma
--  WHERE h.hdks_ma BETWEEN 'HD00000003' AND 'HD00000012'
--  GROUP BY h.hdks_ma, h.hdks_ghichu, h.hdks_trangthai_tt
--  ORDER BY h.hdks_ma;
