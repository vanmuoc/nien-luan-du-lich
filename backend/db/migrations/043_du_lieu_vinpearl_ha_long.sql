-- 043_du_lieu_vinpearl_ha_long.sql
-- Mục đích: nạp khách sạn KS00000003 "Vinpearl Resort & Spa Hạ Long" + 9 hạng phòng
--           + 90 phòng + ảnh + tiện nghi + giá 5 khung giờ + trạng thái duyệt TTDP03.
-- Sinh tự động bởi: node db/seed/seedVinpearlHaLong.js --emit-sql=<file này>
-- Lưu ý:
--   * Chỉ là DML, không có DDL.
--   * ks_hashpass để placeholder; muốn tài khoản đăng nhập được thì chạy script seed
--     (script sinh hash bcrypt từ mật khẩu dev, xem AGENTS.md §6.1).
--   * Dọn dẹp: 044_don_dep_vinpearl_ha_long.sql
--   * File này chỉ chứa câu INSERT: nếu KS00000003 đã có dữ liệu thì chạy
--     044_don_dep_vinpearl_ha_long.sql trước, hoặc dùng
--     node db/seed/seedVinpearlHaLong.js --force.
BEGIN;

INSERT INTO dia_chi (dc_ma, dc_mota, dc_gps, xa_ma) VALUES ('DC_688578', 'Vinpearl Resort & Spa Hạ Long', NULL, '06673');
INSERT INTO khachsan
       (ks_ma, ks_ten, ks_sdt, ks_ts_tang, ks_ts_phong, ks_danhgia,
        ks_email, ks_hashpass, ks_theodoi, dc_ma)
     VALUES ('KS00000003', 'Vinpearl Resort & Spa Hạ Long', '0798239093', 8, 90, NULL, 'muocb2303@student.ctu.edu.vn', '<bcrypt-hash>', 0, 'DC_688578');
INSERT INTO khu (khu_ma, khu_ten, khu_mota, ks_ma) VALUES ('KHU0000003', 'Khu A', 'Khu phòng khách sạn', 'KS00000003');
INSERT INTO tang (tang_stt, tang_ten, khu_ma, thu_tu) VALUES ('TANG000024', 'HL-1', 'KHU0000003', 1);
INSERT INTO tang (tang_stt, tang_ten, khu_ma, thu_tu) VALUES ('TANG000025', 'HL-2', 'KHU0000003', 2);
INSERT INTO tang (tang_stt, tang_ten, khu_ma, thu_tu) VALUES ('TANG000026', 'HL-3', 'KHU0000003', 3);
INSERT INTO tang (tang_stt, tang_ten, khu_ma, thu_tu) VALUES ('TANG000027', 'HL-4', 'KHU0000003', 4);
INSERT INTO tang (tang_stt, tang_ten, khu_ma, thu_tu) VALUES ('TANG000028', 'HL-5', 'KHU0000003', 5);
INSERT INTO tang (tang_stt, tang_ten, khu_ma, thu_tu) VALUES ('TANG000029', 'HL-6', 'KHU0000003', 6);
INSERT INTO tang (tang_stt, tang_ten, khu_ma, thu_tu) VALUES ('TANG000030', 'HL-7', 'KHU0000003', 7);
INSERT INTO tang (tang_stt, tang_ten, khu_ma, thu_tu) VALUES ('TANG000031', 'HL-8', 'KHU0000003', 8);
INSERT INTO phong_khung_gio (kg_ma, kg_ten, kg_checkin, kg_checkout, ks_ma)
       VALUES ('KG00000011', 'Qua Đêm', '18:00', '06:00', 'KS00000003');
INSERT INTO phong_khung_gio (kg_ma, kg_ten, kg_checkin, kg_checkout, ks_ma)
       VALUES ('KG00000012', 'Sáng 1', '06:30', '08:30', 'KS00000003');
INSERT INTO phong_khung_gio (kg_ma, kg_ten, kg_checkin, kg_checkout, ks_ma)
       VALUES ('KG00000013', 'Sáng 2', '09:00', '11:00', 'KS00000003');
INSERT INTO phong_khung_gio (kg_ma, kg_ten, kg_checkin, kg_checkout, ks_ma)
       VALUES ('KG00000014', 'Trưa', '11:30', '13:30', 'KS00000003');
INSERT INTO phong_khung_gio (kg_ma, kg_ten, kg_checkin, kg_checkout, ks_ma)
       VALUES ('KG00000015', 'Chiều 1', '14:00', '16:00', 'KS00000003');
INSERT INTO hinhanhkhachsan
         (haks_ma, haks_link, haks_anhchinh, haks_mota, haks_sothutu, ks_ma)
       VALUES ('HKS0000009', 'https://statics.vinpearl.com/VPRSHL%20Facade12_1738904154.jpg', TRUE, 'Ảnh khách sạn 1', 1, 'KS00000003');
INSERT INTO hinhanhkhachsan
         (haks_ma, haks_link, haks_anhchinh, haks_mota, haks_sothutu, ks_ma)
       VALUES ('HKS0000010', 'https://statics.vinpearl.com/VPRSHL_Landscape10_1738904143.jpg', FALSE, 'Ảnh khách sạn 2', 2, 'KS00000003');
INSERT INTO hinhanhkhachsan
         (haks_ma, haks_link, haks_anhchinh, haks_mota, haks_sothutu, ks_ma)
       VALUES ('HKS0000011', 'https://statics.vinpearl.com/20231204_PAVILION05232_1738904254.jpg', FALSE, 'Ảnh khách sạn 3', 3, 'KS00000003');
INSERT INTO hinhanhkhachsan
         (haks_ma, haks_link, haks_anhchinh, haks_mota, haks_sothutu, ks_ma)
       VALUES ('HKS0000012', 'https://statics.vinpearl.com/VPRSHL%20Pearl%20Lounge1_1738904332.jpg', FALSE, 'Ảnh khách sạn 4', 4, 'KS00000003');
INSERT INTO hinhanhkhachsan
         (haks_ma, haks_link, haks_anhchinh, haks_mota, haks_sothutu, ks_ma)
       VALUES ('HKS0000013', 'https://statics.vinpearl.com/anh-thumb-cover2_1734056116.jpg', FALSE, 'Ảnh khách sạn 5', 5, 'KS00000003');
INSERT INTO hinhanhkhachsan
         (haks_ma, haks_link, haks_anhchinh, haks_mota, haks_sothutu, ks_ma)
       VALUES ('HKS0000014', 'https://statics.vinpearl.com/anh-thumb-cover_1734055999.jpg', FALSE, 'Ảnh khách sạn 6', 6, 'KS00000003');
INSERT INTO danhmucphong (dmp_ma, dmp_ten, dmp_mota, dmp_icon, dmp_danhgia, ks_ma)
       VALUES ('DMP0000006', 'Deluxe Giường Đôi', 'Phòng Deluxe 38 m² hướng vườn, giường đôi lớn, đầy đủ tiện nghi cho kỳ nghỉ của cặp đôi hoặc gia đình nhỏ.', NULL, NULL, 'KS00000003');
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000124', 'Deluxe Giường Đôi', NULL, 4, 38, 0, 0, 0, 'TANG000024', 'DMP0000006', 'DBL', 'NDV_2537', TRUE, 'GRP179756784686300');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000124', 'TTDP03', now());
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000152', 'https://booking-static.vinpearl.com/room_types/0eaf65888e434d00815f69baa061ffb0_2.jpg', TRUE, 0, 'Deluxe Giường Đôi - ảnh 1', 'P0000124');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000153', 'https://booking-static.vinpearl.com/room_types/4742df6d6b864f23ae9615d554fa02c1_4.jpg', FALSE, 1, 'Deluxe Giường Đôi - ảnh 2', 'P0000124');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000154', 'https://booking-static.vinpearl.com/room_types/bd15da5a93684f5cb8d57e11debd5c33_VPRSHL_Deluxe%20Garden2.jpg', FALSE, 2, 'Deluxe Giường Đôi - ảnh 3', 'P0000124');
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP001', 'P0000124', 'PHAB83F902', NULL, FALSE, NULL, 0, 0);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP002', 'P0000124', 'PHA88E7438', NULL, FALSE, NULL, 0, 1);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP003', 'P0000124', 'PHAE57C4FB', NULL, FALSE, NULL, 0, 2);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP004', 'P0000124', 'PHA0943F43', NULL, FALSE, NULL, 0, 3);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP005', 'P0000124', 'PHADAED8D5', NULL, FALSE, NULL, 0, 4);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP006', 'P0000124', 'PHA7892474', NULL, FALSE, NULL, 0, 5);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP007', 'P0000124', 'PHA04671EC', NULL, FALSE, NULL, 0, 6);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP008', 'P0000124', 'PHA445203E', NULL, FALSE, NULL, 0, 7);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP009', 'P0000124', 'PHAA34500E', NULL, FALSE, NULL, 0, 8);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP010', 'P0000124', 'PHAA3DD341', NULL, FALSE, NULL, 0, 9);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP011', 'P0000124', 'PHA0D9CC84', NULL, FALSE, NULL, 0, 10);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP012', 'P0000124', 'PHAC85B5AB', NULL, FALSE, NULL, 0, 11);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP013', 'P0000124', 'PHAF1F08E7', NULL, FALSE, NULL, 0, 12);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP014', 'P0000124', 'PHA8E6F2C9', NULL, FALSE, NULL, 0, 13);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP015', 'P0000124', 'PHA4ADB8D9', NULL, FALSE, NULL, 0, 14);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP016', 'P0000124', 'PHAF6A461B', NULL, FALSE, NULL, 0, 15);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP017', 'P0000124', 'PHA7595567', NULL, FALSE, NULL, 0, 16);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP018', 'P0000124', 'PHA1BA511C', NULL, FALSE, NULL, 0, 17);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP019', 'P0000124', 'PHAA5F04AC', NULL, FALSE, NULL, 0, 18);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP020', 'P0000124', 'PHAC16B982', NULL, FALSE, NULL, 0, 19);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000124', 'KG00000011', 3950000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 14, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000124', 'KG00000012', 2400000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 14, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000124', 'KG00000013', 2400000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 14, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000124', 'KG00000014', 1900000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 14, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000124', 'KG00000015', 2600000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 14, CURRENT_DATE);
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000125', 'HL.101', 'HL.101', 4, 38, 0, 0, 0, 'TANG000024', 'DMP0000006', 'DBL', 'NDV_2537', FALSE, 'GRP179756784686300');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000125', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000126', 'HL.102', 'HL.102', 4, 38, 0, 0, 0, 'TANG000024', 'DMP0000006', 'DBL', 'NDV_2537', FALSE, 'GRP179756784686300');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000126', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000127', 'HL.103', 'HL.103', 4, 38, 0, 0, 0, 'TANG000024', 'DMP0000006', 'DBL', 'NDV_2537', FALSE, 'GRP179756784686300');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000127', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000128', 'HL.104', 'HL.104', 4, 38, 0, 0, 0, 'TANG000024', 'DMP0000006', 'DBL', 'NDV_2537', FALSE, 'GRP179756784686300');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000128', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000129', 'HL.105', 'HL.105', 4, 38, 0, 0, 0, 'TANG000024', 'DMP0000006', 'DBL', 'NDV_2537', FALSE, 'GRP179756784686300');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000129', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000130', 'HL.106', 'HL.106', 4, 38, 0, 0, 0, 'TANG000024', 'DMP0000006', 'DBL', 'NDV_2537', FALSE, 'GRP179756784686300');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000130', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000131', 'HL.107', 'HL.107', 4, 38, 0, 0, 0, 'TANG000024', 'DMP0000006', 'DBL', 'NDV_2537', FALSE, 'GRP179756784686300');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000131', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000132', 'HL.108', 'HL.108', 4, 38, 0, 0, 0, 'TANG000024', 'DMP0000006', 'DBL', 'NDV_2537', FALSE, 'GRP179756784686300');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000132', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000133', 'HL.109', 'HL.109', 4, 38, 0, 0, 0, 'TANG000024', 'DMP0000006', 'DBL', 'NDV_2537', FALSE, 'GRP179756784686300');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000133', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000134', 'HL.110', 'HL.110', 4, 38, 0, 0, 0, 'TANG000024', 'DMP0000006', 'DBL', 'NDV_2537', FALSE, 'GRP179756784686300');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000134', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000135', 'HL.111', 'HL.111', 4, 38, 0, 0, 0, 'TANG000024', 'DMP0000006', 'DBL', 'NDV_2537', FALSE, 'GRP179756784686300');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000135', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000136', 'HL.112', 'HL.112', 4, 38, 0, 0, 0, 'TANG000024', 'DMP0000006', 'DBL', 'NDV_2537', FALSE, 'GRP179756784686300');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000136', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000137', 'HL.113', 'HL.113', 4, 38, 0, 0, 0, 'TANG000024', 'DMP0000006', 'DBL', 'NDV_2537', FALSE, 'GRP179756784686300');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000137', 'TTDP03', now());
INSERT INTO danhmucphong (dmp_ma, dmp_ten, dmp_mota, dmp_icon, dmp_danhgia, ks_ma)
       VALUES ('DMP0000007', 'Deluxe 2 Giường Đơn', 'Phòng Deluxe 38 m² hướng vườn với 2 giường đơn, phù hợp nhóm bạn hoặc gia đình.', NULL, NULL, 'KS00000003');
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000138', 'Deluxe 2 Giường Đơn', NULL, 4, 38, 0, 0, 0, 'TANG000025', 'DMP0000007', 'TWN', 'NDV_2537', TRUE, 'GRP179756784688801');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000138', 'TTDP03', now());
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000155', 'https://booking-static.vinpearl.com/room_types/171a590114c247a79a997cb0132aced2_HL1.jpg', TRUE, 0, 'Deluxe 2 Giường Đơn - ảnh 1', 'P0000138');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000156', 'https://booking-static.vinpearl.com/room_types/271bfcb403da46af99c86dd34aab76ae_HL2.jpg', FALSE, 1, 'Deluxe 2 Giường Đơn - ảnh 2', 'P0000138');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000157', 'https://booking-static.vinpearl.com/room_types/16024ae70da54ce2b25cae489e40a0db_HL3.jpg', FALSE, 2, 'Deluxe 2 Giường Đơn - ảnh 3', 'P0000138');
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP001', 'P0000138', 'PHAE8FF97A', NULL, FALSE, NULL, 0, 0);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP002', 'P0000138', 'PHA32ABC15', NULL, FALSE, NULL, 0, 1);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP003', 'P0000138', 'PHA8D8D5F9', NULL, FALSE, NULL, 0, 2);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP004', 'P0000138', 'PHA3043B85', NULL, FALSE, NULL, 0, 3);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP005', 'P0000138', 'PHA00295DF', NULL, FALSE, NULL, 0, 4);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP006', 'P0000138', 'PHA4264254', NULL, FALSE, NULL, 0, 5);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP007', 'P0000138', 'PHA57B295A', NULL, FALSE, NULL, 0, 6);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP008', 'P0000138', 'PHAAFD1B27', NULL, FALSE, NULL, 0, 7);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP009', 'P0000138', 'PHA2586B3D', NULL, FALSE, NULL, 0, 8);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP010', 'P0000138', 'PHA9FA16C2', NULL, FALSE, NULL, 0, 9);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP011', 'P0000138', 'PHADACF899', NULL, FALSE, NULL, 0, 10);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP012', 'P0000138', 'PHA4BE7A44', NULL, FALSE, NULL, 0, 11);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP013', 'P0000138', 'PHA12742A9', NULL, FALSE, NULL, 0, 12);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP014', 'P0000138', 'PHA3A6200A', NULL, FALSE, NULL, 0, 13);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP015', 'P0000138', 'PHADEA5265', NULL, FALSE, NULL, 0, 14);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP016', 'P0000138', 'PHA6631601', NULL, FALSE, NULL, 0, 15);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP017', 'P0000138', 'PHA44827EE', NULL, FALSE, NULL, 0, 16);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP018', 'P0000138', 'PHADB1F0AA', NULL, FALSE, NULL, 0, 17);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP019', 'P0000138', 'PHA05DA986', NULL, FALSE, NULL, 0, 18);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP020', 'P0000138', 'PHA2A52731', NULL, FALSE, NULL, 0, 19);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000138', 'KG00000011', 3950000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 14, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000138', 'KG00000012', 2400000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 14, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000138', 'KG00000013', 2400000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 14, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000138', 'KG00000014', 1900000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 14, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000138', 'KG00000015', 2600000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 14, CURRENT_DATE);
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000139', 'HL.201', 'HL.201', 4, 38, 0, 0, 0, 'TANG000025', 'DMP0000007', 'TWN', 'NDV_2537', FALSE, 'GRP179756784688801');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000139', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000140', 'HL.202', 'HL.202', 4, 38, 0, 0, 0, 'TANG000025', 'DMP0000007', 'TWN', 'NDV_2537', FALSE, 'GRP179756784688801');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000140', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000141', 'HL.203', 'HL.203', 4, 38, 0, 0, 0, 'TANG000025', 'DMP0000007', 'TWN', 'NDV_2537', FALSE, 'GRP179756784688801');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000141', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000142', 'HL.204', 'HL.204', 4, 38, 0, 0, 0, 'TANG000025', 'DMP0000007', 'TWN', 'NDV_2537', FALSE, 'GRP179756784688801');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000142', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000143', 'HL.205', 'HL.205', 4, 38, 0, 0, 0, 'TANG000025', 'DMP0000007', 'TWN', 'NDV_2537', FALSE, 'GRP179756784688801');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000143', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000144', 'HL.206', 'HL.206', 4, 38, 0, 0, 0, 'TANG000025', 'DMP0000007', 'TWN', 'NDV_2537', FALSE, 'GRP179756784688801');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000144', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000145', 'HL.207', 'HL.207', 4, 38, 0, 0, 0, 'TANG000025', 'DMP0000007', 'TWN', 'NDV_2537', FALSE, 'GRP179756784688801');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000145', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000146', 'HL.208', 'HL.208', 4, 38, 0, 0, 0, 'TANG000025', 'DMP0000007', 'TWN', 'NDV_2537', FALSE, 'GRP179756784688801');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000146', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000147', 'HL.209', 'HL.209', 4, 38, 0, 0, 0, 'TANG000025', 'DMP0000007', 'TWN', 'NDV_2537', FALSE, 'GRP179756784688801');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000147', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000148', 'HL.210', 'HL.210', 4, 38, 0, 0, 0, 'TANG000025', 'DMP0000007', 'TWN', 'NDV_2537', FALSE, 'GRP179756784688801');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000148', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000149', 'HL.211', 'HL.211', 4, 38, 0, 0, 0, 'TANG000025', 'DMP0000007', 'TWN', 'NDV_2537', FALSE, 'GRP179756784688801');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000149', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000150', 'HL.212', 'HL.212', 4, 38, 0, 0, 0, 'TANG000025', 'DMP0000007', 'TWN', 'NDV_2537', FALSE, 'GRP179756784688801');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000150', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000151', 'HL.213', 'HL.213', 4, 38, 0, 0, 0, 'TANG000025', 'DMP0000007', 'TWN', 'NDV_2537', FALSE, 'GRP179756784688801');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000151', 'TTDP03', now());
INSERT INTO danhmucphong (dmp_ma, dmp_ten, dmp_mota, dmp_icon, dmp_danhgia, ks_ma)
       VALUES ('DMP0000008', 'Deluxe Hướng Biển Giường Đôi', 'Phòng 38 m² view biển, giường đôi sang trọng, ban công rộng mở ra vịnh Hạ Long.', NULL, NULL, 'KS00000003');
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000152', 'Deluxe Hướng Biển Giường Đôi', NULL, 4, 38, 0, 0, 0, 'TANG000026', 'DMP0000008', 'DBL', 'NDV_2537', TRUE, 'GRP179756784689702');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000152', 'TTDP03', now());
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000158', 'https://booking-static.vinpearl.com/room_types/e72ede76c2fb4db4a8c5aeb4731f08bd_1.jpg', TRUE, 0, 'Deluxe Hướng Biển Giường Đôi - ảnh 1', 'P0000152');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000159', 'https://booking-static.vinpearl.com/room_types/4fabed92e2554a05a07c764a34d2eaba_2.jpg', FALSE, 1, 'Deluxe Hướng Biển Giường Đôi - ảnh 2', 'P0000152');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000160', 'https://booking-static.vinpearl.com/room_types/fd9b859cd7b949bc860eaed3765d184a_3.jpg', FALSE, 2, 'Deluxe Hướng Biển Giường Đôi - ảnh 3', 'P0000152');
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP001', 'P0000152', 'PHA4AD5014', NULL, FALSE, NULL, 0, 0);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP002', 'P0000152', 'PHAB129E17', NULL, FALSE, NULL, 0, 1);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP003', 'P0000152', 'PHA2568777', NULL, FALSE, NULL, 0, 2);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP004', 'P0000152', 'PHA70AF37B', NULL, FALSE, NULL, 0, 3);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP005', 'P0000152', 'PHA433BB1B', NULL, FALSE, NULL, 0, 4);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP006', 'P0000152', 'PHA5D3D2BA', NULL, FALSE, NULL, 0, 5);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP007', 'P0000152', 'PHA0683A85', NULL, FALSE, NULL, 0, 6);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP008', 'P0000152', 'PHA2830AF7', NULL, FALSE, NULL, 0, 7);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP009', 'P0000152', 'PHAAD1DD0B', NULL, FALSE, NULL, 0, 8);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP010', 'P0000152', 'PHA699AF45', NULL, FALSE, NULL, 0, 9);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP011', 'P0000152', 'PHA57448DF', NULL, FALSE, NULL, 0, 10);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP012', 'P0000152', 'PHA35CED48', NULL, FALSE, NULL, 0, 11);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP013', 'P0000152', 'PHA5680FE3', NULL, FALSE, NULL, 0, 12);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP014', 'P0000152', 'PHAE7306E7', NULL, FALSE, NULL, 0, 13);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP015', 'P0000152', 'PHA1DB2A8C', NULL, FALSE, NULL, 0, 14);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP016', 'P0000152', 'PHA21814B1', NULL, FALSE, NULL, 0, 15);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP017', 'P0000152', 'PHA25CA3E4', NULL, FALSE, NULL, 0, 16);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP018', 'P0000152', 'PHA868E7D4', NULL, FALSE, NULL, 0, 17);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP019', 'P0000152', 'PHA0F52CDD', NULL, FALSE, NULL, 0, 18);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP020', 'P0000152', 'PHAC108E81', NULL, FALSE, NULL, 0, 19);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000152', 'KG00000011', 4200000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 12, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000152', 'KG00000012', 2550000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 12, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000152', 'KG00000013', 2550000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 12, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000152', 'KG00000014', 2050000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 12, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000152', 'KG00000015', 2750000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 12, CURRENT_DATE);
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000153', 'HL.301', 'HL.301', 4, 38, 0, 0, 0, 'TANG000026', 'DMP0000008', 'DBL', 'NDV_2537', FALSE, 'GRP179756784689702');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000153', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000154', 'HL.302', 'HL.302', 4, 38, 0, 0, 0, 'TANG000026', 'DMP0000008', 'DBL', 'NDV_2537', FALSE, 'GRP179756784689702');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000154', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000155', 'HL.303', 'HL.303', 4, 38, 0, 0, 0, 'TANG000026', 'DMP0000008', 'DBL', 'NDV_2537', FALSE, 'GRP179756784689702');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000155', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000156', 'HL.304', 'HL.304', 4, 38, 0, 0, 0, 'TANG000026', 'DMP0000008', 'DBL', 'NDV_2537', FALSE, 'GRP179756784689702');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000156', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000157', 'HL.305', 'HL.305', 4, 38, 0, 0, 0, 'TANG000026', 'DMP0000008', 'DBL', 'NDV_2537', FALSE, 'GRP179756784689702');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000157', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000158', 'HL.306', 'HL.306', 4, 38, 0, 0, 0, 'TANG000026', 'DMP0000008', 'DBL', 'NDV_2537', FALSE, 'GRP179756784689702');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000158', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000159', 'HL.307', 'HL.307', 4, 38, 0, 0, 0, 'TANG000026', 'DMP0000008', 'DBL', 'NDV_2537', FALSE, 'GRP179756784689702');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000159', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000160', 'HL.308', 'HL.308', 4, 38, 0, 0, 0, 'TANG000026', 'DMP0000008', 'DBL', 'NDV_2537', FALSE, 'GRP179756784689702');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000160', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000161', 'HL.309', 'HL.309', 4, 38, 0, 0, 0, 'TANG000026', 'DMP0000008', 'DBL', 'NDV_2537', FALSE, 'GRP179756784689702');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000161', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000162', 'HL.310', 'HL.310', 4, 38, 0, 0, 0, 'TANG000026', 'DMP0000008', 'DBL', 'NDV_2537', FALSE, 'GRP179756784689702');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000162', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000163', 'HL.311', 'HL.311', 4, 38, 0, 0, 0, 'TANG000026', 'DMP0000008', 'DBL', 'NDV_2537', FALSE, 'GRP179756784689702');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000163', 'TTDP03', now());
INSERT INTO danhmucphong (dmp_ma, dmp_ten, dmp_mota, dmp_icon, dmp_danhgia, ks_ma)
       VALUES ('DMP0000009', 'Deluxe Hướng Biển 2 Giường Đơn', 'Phòng 38 m² view biển với 2 giường đơn, phù hợp nhóm bạn và gia đình.', NULL, NULL, 'KS00000003');
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000164', 'Deluxe Hướng Biển 2 Giường Đơn', NULL, 4, 38, 0, 0, 0, 'TANG000027', 'DMP0000009', 'TWN', 'NDV_2537', TRUE, 'GRP179756784690403');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000164', 'TTDP03', now());
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000161', 'https://booking-static.vinpearl.com/room_types/d0caf9db27c345878e992fe444b3d7b3_1.jpg', TRUE, 0, 'Deluxe Hướng Biển 2 Giường Đơn - ảnh 1', 'P0000164');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000162', 'https://booking-static.vinpearl.com/room_types/f871526240b54bb795ebe03b75763c7e_2.jpg', FALSE, 1, 'Deluxe Hướng Biển 2 Giường Đơn - ảnh 2', 'P0000164');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000163', 'https://booking-static.vinpearl.com/room_types/dddc314633e94f928cb8ace30aceaf7a_3.jpg', FALSE, 2, 'Deluxe Hướng Biển 2 Giường Đơn - ảnh 3', 'P0000164');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000164', 'https://booking-static.vinpearl.com/room_types/4f38ddf7290347f6bd553c23987ea557_4.jpg', FALSE, 3, 'Deluxe Hướng Biển 2 Giường Đơn - ảnh 4', 'P0000164');
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP001', 'P0000164', 'PHA4F889B1', NULL, FALSE, NULL, 0, 0);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP002', 'P0000164', 'PHA7F9624F', NULL, FALSE, NULL, 0, 1);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP003', 'P0000164', 'PHA74B4E24', NULL, FALSE, NULL, 0, 2);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP004', 'P0000164', 'PHAFE93982', NULL, FALSE, NULL, 0, 3);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP005', 'P0000164', 'PHA5DA611C', NULL, FALSE, NULL, 0, 4);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP006', 'P0000164', 'PHA4AA9C45', NULL, FALSE, NULL, 0, 5);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP007', 'P0000164', 'PHAD458CDB', NULL, FALSE, NULL, 0, 6);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP008', 'P0000164', 'PHACE25180', NULL, FALSE, NULL, 0, 7);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP009', 'P0000164', 'PHA955BBCF', NULL, FALSE, NULL, 0, 8);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP010', 'P0000164', 'PHAEC14733', NULL, FALSE, NULL, 0, 9);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP011', 'P0000164', 'PHAE5F5473', NULL, FALSE, NULL, 0, 10);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP012', 'P0000164', 'PHAC5DFFDF', NULL, FALSE, NULL, 0, 11);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP013', 'P0000164', 'PHA7302909', NULL, FALSE, NULL, 0, 12);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP014', 'P0000164', 'PHA8FF6F9A', NULL, FALSE, NULL, 0, 13);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP015', 'P0000164', 'PHA144D4F6', NULL, FALSE, NULL, 0, 14);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP016', 'P0000164', 'PHA0968E90', NULL, FALSE, NULL, 0, 15);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP017', 'P0000164', 'PHAD8BABEE', NULL, FALSE, NULL, 0, 16);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP018', 'P0000164', 'PHA8D9E62C', NULL, FALSE, NULL, 0, 17);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP019', 'P0000164', 'PHA96AB9CD', NULL, FALSE, NULL, 0, 18);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP020', 'P0000164', 'PHADE9B006', NULL, FALSE, NULL, 0, 19);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000164', 'KG00000011', 4200000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 12, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000164', 'KG00000012', 2550000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 12, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000164', 'KG00000013', 2550000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 12, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000164', 'KG00000014', 2050000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 12, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000164', 'KG00000015', 2750000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 12, CURRENT_DATE);
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000165', 'HL.401', 'HL.401', 4, 38, 0, 0, 0, 'TANG000027', 'DMP0000009', 'TWN', 'NDV_2537', FALSE, 'GRP179756784690403');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000165', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000166', 'HL.402', 'HL.402', 4, 38, 0, 0, 0, 'TANG000027', 'DMP0000009', 'TWN', 'NDV_2537', FALSE, 'GRP179756784690403');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000166', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000167', 'HL.403', 'HL.403', 4, 38, 0, 0, 0, 'TANG000027', 'DMP0000009', 'TWN', 'NDV_2537', FALSE, 'GRP179756784690403');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000167', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000168', 'HL.404', 'HL.404', 4, 38, 0, 0, 0, 'TANG000027', 'DMP0000009', 'TWN', 'NDV_2537', FALSE, 'GRP179756784690403');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000168', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000169', 'HL.405', 'HL.405', 4, 38, 0, 0, 0, 'TANG000027', 'DMP0000009', 'TWN', 'NDV_2537', FALSE, 'GRP179756784690403');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000169', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000170', 'HL.406', 'HL.406', 4, 38, 0, 0, 0, 'TANG000027', 'DMP0000009', 'TWN', 'NDV_2537', FALSE, 'GRP179756784690403');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000170', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000171', 'HL.407', 'HL.407', 4, 38, 0, 0, 0, 'TANG000027', 'DMP0000009', 'TWN', 'NDV_2537', FALSE, 'GRP179756784690403');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000171', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000172', 'HL.408', 'HL.408', 4, 38, 0, 0, 0, 'TANG000027', 'DMP0000009', 'TWN', 'NDV_2537', FALSE, 'GRP179756784690403');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000172', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000173', 'HL.409', 'HL.409', 4, 38, 0, 0, 0, 'TANG000027', 'DMP0000009', 'TWN', 'NDV_2537', FALSE, 'GRP179756784690403');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000173', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000174', 'HL.410', 'HL.410', 4, 38, 0, 0, 0, 'TANG000027', 'DMP0000009', 'TWN', 'NDV_2537', FALSE, 'GRP179756784690403');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000174', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000175', 'HL.411', 'HL.411', 4, 38, 0, 0, 0, 'TANG000027', 'DMP0000009', 'TWN', 'NDV_2537', FALSE, 'GRP179756784690403');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000175', 'TTDP03', now());
INSERT INTO danhmucphong (dmp_ma, dmp_ten, dmp_mota, dmp_icon, dmp_danhgia, ks_ma)
       VALUES ('DMP0000010', 'Deluxe Sân Vườn Giường Đôi', 'Phòng 38 m² có sân hiên riêng nhìn ra vườn, giường đôi và bồn tắm.', NULL, NULL, 'KS00000003');
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000176', 'Deluxe Sân Vườn Giường Đôi', NULL, 4, 38, 0, 0, 0, 'TANG000028', 'DMP0000010', 'DBL', 'NDV_2537', TRUE, 'GRP179756784692204');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000176', 'TTDP03', now());
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000165', 'https://booking-static.vinpearl.com/room_types/efc334dfb39844fc8c346209e1e7823a_VPRSHL_Deluxe%20Terrace1.jpg', TRUE, 0, 'Deluxe Sân Vườn Giường Đôi - ảnh 1', 'P0000176');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000166', 'https://booking-static.vinpearl.com/room_types/d9a72670516a4641ad7a77572bc472d6_VPRSHL_Deluxe%20Terrace2.jpg', FALSE, 1, 'Deluxe Sân Vườn Giường Đôi - ảnh 2', 'P0000176');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000167', 'https://booking-static.vinpearl.com/room_types/07b9462ae6de4eaeb432546eab220508_VPRSHL_Deluxe%20Terrace5.jpg', FALSE, 2, 'Deluxe Sân Vườn Giường Đôi - ảnh 3', 'P0000176');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000168', 'https://booking-static.vinpearl.com/room_types/924ed03895e14d0ab7ce8d74f3f0a46a_VPRSHL_Deluxe%20Terrace3.jpg', FALSE, 3, 'Deluxe Sân Vườn Giường Đôi - ảnh 4', 'P0000176');
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP001', 'P0000176', 'PHAB1DC6A9', NULL, FALSE, NULL, 0, 0);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP002', 'P0000176', 'PHAD67C08B', NULL, FALSE, NULL, 0, 1);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP003', 'P0000176', 'PHA2DA101C', NULL, FALSE, NULL, 0, 2);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP004', 'P0000176', 'PHAA27D21C', NULL, FALSE, NULL, 0, 3);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP005', 'P0000176', 'PHA4CF4956', NULL, FALSE, NULL, 0, 4);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP006', 'P0000176', 'PHA93D5AFA', NULL, FALSE, NULL, 0, 5);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP007', 'P0000176', 'PHAE078442', NULL, FALSE, NULL, 0, 6);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP008', 'P0000176', 'PHA290311B', NULL, FALSE, NULL, 0, 7);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP009', 'P0000176', 'PHA8E0069F', NULL, FALSE, NULL, 0, 8);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP010', 'P0000176', 'PHA23A880A', NULL, FALSE, NULL, 0, 9);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP011', 'P0000176', 'PHA1682944', NULL, FALSE, NULL, 0, 10);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP012', 'P0000176', 'PHA656A2A9', NULL, FALSE, NULL, 0, 11);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP013', 'P0000176', 'PHA48A44C2', NULL, FALSE, NULL, 0, 12);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP014', 'P0000176', 'PHADE26A15', NULL, FALSE, NULL, 0, 13);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP015', 'P0000176', 'PHAFFE6898', NULL, FALSE, NULL, 0, 14);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP016', 'P0000176', 'PHA2F50FAE', NULL, FALSE, NULL, 0, 15);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP017', 'P0000176', 'PHA257FE19', NULL, FALSE, NULL, 0, 16);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP018', 'P0000176', 'PHA9E94B9B', NULL, FALSE, NULL, 0, 17);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP019', 'P0000176', 'PHAD1943DA', NULL, FALSE, NULL, 0, 18);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP020', 'P0000176', 'PHA24F6EF8', NULL, FALSE, NULL, 0, 19);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000176', 'KG00000011', 4200000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 12, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000176', 'KG00000012', 2550000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 12, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000176', 'KG00000013', 2550000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 12, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000176', 'KG00000014', 2050000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 12, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000176', 'KG00000015', 2750000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 12, CURRENT_DATE);
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000177', 'HL.501', 'HL.501', 4, 38, 0, 0, 0, 'TANG000028', 'DMP0000010', 'DBL', 'NDV_2537', FALSE, 'GRP179756784692204');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000177', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000178', 'HL.502', 'HL.502', 4, 38, 0, 0, 0, 'TANG000028', 'DMP0000010', 'DBL', 'NDV_2537', FALSE, 'GRP179756784692204');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000178', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000179', 'HL.503', 'HL.503', 4, 38, 0, 0, 0, 'TANG000028', 'DMP0000010', 'DBL', 'NDV_2537', FALSE, 'GRP179756784692204');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000179', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000180', 'HL.504', 'HL.504', 4, 38, 0, 0, 0, 'TANG000028', 'DMP0000010', 'DBL', 'NDV_2537', FALSE, 'GRP179756784692204');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000180', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000181', 'HL.505', 'HL.505', 4, 38, 0, 0, 0, 'TANG000028', 'DMP0000010', 'DBL', 'NDV_2537', FALSE, 'GRP179756784692204');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000181', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000182', 'HL.506', 'HL.506', 4, 38, 0, 0, 0, 'TANG000028', 'DMP0000010', 'DBL', 'NDV_2537', FALSE, 'GRP179756784692204');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000182', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000183', 'HL.507', 'HL.507', 4, 38, 0, 0, 0, 'TANG000028', 'DMP0000010', 'DBL', 'NDV_2537', FALSE, 'GRP179756784692204');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000183', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000184', 'HL.508', 'HL.508', 4, 38, 0, 0, 0, 'TANG000028', 'DMP0000010', 'DBL', 'NDV_2537', FALSE, 'GRP179756784692204');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000184', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000185', 'HL.509', 'HL.509', 4, 38, 0, 0, 0, 'TANG000028', 'DMP0000010', 'DBL', 'NDV_2537', FALSE, 'GRP179756784692204');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000185', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000186', 'HL.510', 'HL.510', 4, 38, 0, 0, 0, 'TANG000028', 'DMP0000010', 'DBL', 'NDV_2537', FALSE, 'GRP179756784692204');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000186', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000187', 'HL.511', 'HL.511', 4, 38, 0, 0, 0, 'TANG000028', 'DMP0000010', 'DBL', 'NDV_2537', FALSE, 'GRP179756784692204');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000187', 'TTDP03', now());
INSERT INTO danhmucphong (dmp_ma, dmp_ten, dmp_mota, dmp_icon, dmp_danhgia, ks_ma)
       VALUES ('DMP0000011', 'Deluxe Sân Vườn 2 Giường Đơn', 'Phòng 38 m² có sân hiên riêng nhìn ra vườn với 2 giường đơn.', NULL, NULL, 'KS00000003');
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000188', 'Deluxe Sân Vườn 2 Giường Đơn', NULL, 4, 38, 0, 0, 0, 'TANG000029', 'DMP0000011', 'TWN', 'NDV_2537', TRUE, 'GRP179756784693205');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000188', 'TTDP03', now());
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000169', 'https://booking-static.vinpearl.com/room_types/235bc7d91e13472d93be63546d18ed1e_VPRSHL_Deluxe_Terrace_1.jpg', TRUE, 0, 'Deluxe Sân Vườn 2 Giường Đơn - ảnh 1', 'P0000188');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000170', 'https://booking-static.vinpearl.com/room_types/c06c1c5dbba54add8d487afc0d24628a_VPRSHL_Deluxe_Terrace_2.jpg', FALSE, 1, 'Deluxe Sân Vườn 2 Giường Đơn - ảnh 2', 'P0000188');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000171', 'https://booking-static.vinpearl.com/room_types/29ac6c33e0844dfe92e2db9efec9ec87_VPRSHL_Deluxe%20Terrace5.jpg', FALSE, 2, 'Deluxe Sân Vườn 2 Giường Đơn - ảnh 3', 'P0000188');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000172', 'https://booking-static.vinpearl.com/room_types/eedfdd87b74945f994686d2cc0e431b2_VPRSHL_Deluxe%20Terrace3.jpg', FALSE, 3, 'Deluxe Sân Vườn 2 Giường Đơn - ảnh 4', 'P0000188');
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP001', 'P0000188', 'PHA8C32A97', NULL, FALSE, NULL, 0, 0);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP002', 'P0000188', 'PHA2120EDB', NULL, FALSE, NULL, 0, 1);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP003', 'P0000188', 'PHA9820136', NULL, FALSE, NULL, 0, 2);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP004', 'P0000188', 'PHA83A9FF4', NULL, FALSE, NULL, 0, 3);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP005', 'P0000188', 'PHA55ED928', NULL, FALSE, NULL, 0, 4);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP006', 'P0000188', 'PHA31F7453', NULL, FALSE, NULL, 0, 5);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP007', 'P0000188', 'PHA8A9B673', NULL, FALSE, NULL, 0, 6);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP008', 'P0000188', 'PHA7908CFE', NULL, FALSE, NULL, 0, 7);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP009', 'P0000188', 'PHAEA00DB9', NULL, FALSE, NULL, 0, 8);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP010', 'P0000188', 'PHAE8E2602', NULL, FALSE, NULL, 0, 9);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP011', 'P0000188', 'PHA6C15B6B', NULL, FALSE, NULL, 0, 10);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP012', 'P0000188', 'PHABB838ED', NULL, FALSE, NULL, 0, 11);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP013', 'P0000188', 'PHAF896986', NULL, FALSE, NULL, 0, 12);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP014', 'P0000188', 'PHAB24CAA7', NULL, FALSE, NULL, 0, 13);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP015', 'P0000188', 'PHAC3910BF', NULL, FALSE, NULL, 0, 14);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP016', 'P0000188', 'PHA1231AF5', NULL, FALSE, NULL, 0, 15);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP017', 'P0000188', 'PHA3075A3E', NULL, FALSE, NULL, 0, 16);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP018', 'P0000188', 'PHAD3FE0DD', NULL, FALSE, NULL, 0, 17);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP019', 'P0000188', 'PHA08BD2A7', NULL, FALSE, NULL, 0, 18);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP020', 'P0000188', 'PHAE694A19', NULL, FALSE, NULL, 0, 19);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000188', 'KG00000011', 4200000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 12, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000188', 'KG00000012', 2550000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 12, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000188', 'KG00000013', 2550000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 12, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000188', 'KG00000014', 2050000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 12, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000188', 'KG00000015', 2750000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 12, CURRENT_DATE);
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000189', 'HL.601', 'HL.601', 4, 38, 0, 0, 0, 'TANG000029', 'DMP0000011', 'TWN', 'NDV_2537', FALSE, 'GRP179756784693205');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000189', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000190', 'HL.602', 'HL.602', 4, 38, 0, 0, 0, 'TANG000029', 'DMP0000011', 'TWN', 'NDV_2537', FALSE, 'GRP179756784693205');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000190', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000191', 'HL.603', 'HL.603', 4, 38, 0, 0, 0, 'TANG000029', 'DMP0000011', 'TWN', 'NDV_2537', FALSE, 'GRP179756784693205');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000191', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000192', 'HL.604', 'HL.604', 4, 38, 0, 0, 0, 'TANG000029', 'DMP0000011', 'TWN', 'NDV_2537', FALSE, 'GRP179756784693205');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000192', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000193', 'HL.605', 'HL.605', 4, 38, 0, 0, 0, 'TANG000029', 'DMP0000011', 'TWN', 'NDV_2537', FALSE, 'GRP179756784693205');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000193', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000194', 'HL.606', 'HL.606', 4, 38, 0, 0, 0, 'TANG000029', 'DMP0000011', 'TWN', 'NDV_2537', FALSE, 'GRP179756784693205');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000194', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000195', 'HL.607', 'HL.607', 4, 38, 0, 0, 0, 'TANG000029', 'DMP0000011', 'TWN', 'NDV_2537', FALSE, 'GRP179756784693205');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000195', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000196', 'HL.608', 'HL.608', 4, 38, 0, 0, 0, 'TANG000029', 'DMP0000011', 'TWN', 'NDV_2537', FALSE, 'GRP179756784693205');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000196', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000197', 'HL.609', 'HL.609', 4, 38, 0, 0, 0, 'TANG000029', 'DMP0000011', 'TWN', 'NDV_2537', FALSE, 'GRP179756784693205');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000197', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000198', 'HL.610', 'HL.610', 4, 38, 0, 0, 0, 'TANG000029', 'DMP0000011', 'TWN', 'NDV_2537', FALSE, 'GRP179756784693205');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000198', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000199', 'HL.611', 'HL.611', 4, 38, 0, 0, 0, 'TANG000029', 'DMP0000011', 'TWN', 'NDV_2537', FALSE, 'GRP179756784693205');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000199', 'TTDP03', now());
INSERT INTO danhmucphong (dmp_ma, dmp_ten, dmp_mota, dmp_icon, dmp_danhgia, ks_ma)
       VALUES ('DMP0000012', 'Family Suite', 'Suite 72 m² gồm 02 phòng thông nhau, hướng trực diện vịnh Hạ Long, phù hợp gia đình.', NULL, NULL, 'KS00000003');
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000200', 'Family Suite', NULL, 4, 72, 0, 0, 0, 'TANG000030', 'DMP0000012', 'FAM', 'NDV_2537', TRUE, 'GRP179756784694406');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000200', 'TTDP03', now());
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000173', 'https://booking-static.vinpearl.com/room_types/85c53b864a6644c781682de1b53797a0_Thu%CC%9B%CC%81%20tu%CC%9B%CC%A3%202.jpeg', TRUE, 0, 'Family Suite - ảnh 1', 'P0000200');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000174', 'https://booking-static.vinpearl.com/room_types/44c4fc8340564fccaf78e3fda69a721d_Thu%CC%9B%CC%81%20tu%CC%9B%CC%A3%201.jpeg', FALSE, 1, 'Family Suite - ảnh 2', 'P0000200');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000175', 'https://booking-static.vinpearl.com/room_types/a3852d440fdb440993e01e47c33c57e3_Thu%CC%9B%CC%81%20tu%CC%9B%CC%A3%204.jpeg', FALSE, 2, 'Family Suite - ảnh 3', 'P0000200');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000176', 'https://booking-static.vinpearl.com/room_types/cbb3b67e2e2942d5816eb6e44aa4f1c8_Thu%CC%9B%CC%81%20tu%CC%9B%CC%A3%203.jpeg', FALSE, 3, 'Family Suite - ảnh 4', 'P0000200');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000177', 'https://booking-static.vinpearl.com/room_types/e676e87faf9d42efbe5f9b0740b613ce_Thu%CC%9B%CC%81%20tu%CC%9B%CC%A3%205.jpeg', FALSE, 4, 'Family Suite - ảnh 5', 'P0000200');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000178', 'https://booking-static.vinpearl.com/room_types/45f6cb1d2e5249d7b9255661d9b7ba8c_Thu%CC%9B%CC%81%20tu%CC%9B%CC%A3%206.jpeg', FALSE, 5, 'Family Suite - ảnh 6', 'P0000200');
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP001', 'P0000200', 'PHA4419D24', NULL, FALSE, NULL, 0, 0);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP002', 'P0000200', 'PHA6639AD1', NULL, FALSE, NULL, 0, 1);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP003', 'P0000200', 'PHA3598896', NULL, FALSE, NULL, 0, 2);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP004', 'P0000200', 'PHA34C7B85', NULL, FALSE, NULL, 0, 3);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP005', 'P0000200', 'PHA7E6BAB2', NULL, FALSE, NULL, 0, 4);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP006', 'P0000200', 'PHAE1FF8C3', NULL, FALSE, NULL, 0, 5);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP007', 'P0000200', 'PHA1CAB55E', NULL, FALSE, NULL, 0, 6);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP008', 'P0000200', 'PHA6B4A1C0', NULL, FALSE, NULL, 0, 7);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP009', 'P0000200', 'PHA2C1064E', NULL, FALSE, NULL, 0, 8);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP010', 'P0000200', 'PHAB716A87', NULL, FALSE, NULL, 0, 9);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP011', 'P0000200', 'PHAC62B5B0', NULL, FALSE, NULL, 0, 10);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP012', 'P0000200', 'PHA7E7294A', NULL, FALSE, NULL, 0, 11);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP013', 'P0000200', 'PHADAC6D64', NULL, FALSE, NULL, 0, 12);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP014', 'P0000200', 'PHA8C71360', NULL, FALSE, NULL, 0, 13);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP015', 'P0000200', 'PHACB6F371', NULL, FALSE, NULL, 0, 14);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP016', 'P0000200', 'PHA025DC90', NULL, FALSE, NULL, 0, 15);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP017', 'P0000200', 'PHA208BBE9', NULL, FALSE, NULL, 0, 16);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP018', 'P0000200', 'PHAA83826D', NULL, FALSE, NULL, 0, 17);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP019', 'P0000200', 'PHA6D08FB1', NULL, FALSE, NULL, 0, 18);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP020', 'P0000200', 'PHAF861441', NULL, FALSE, NULL, 0, 19);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000200', 'KG00000011', 5600000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 8, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000200', 'KG00000012', 3400000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 8, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000200', 'KG00000013', 3400000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 8, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000200', 'KG00000014', 2700000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 8, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000200', 'KG00000015', 3700000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 8, CURRENT_DATE);
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000201', 'HL.701', 'HL.701', 4, 72, 0, 0, 0, 'TANG000030', 'DMP0000012', 'FAM', 'NDV_2537', FALSE, 'GRP179756784694406');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000201', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000202', 'HL.702', 'HL.702', 4, 72, 0, 0, 0, 'TANG000030', 'DMP0000012', 'FAM', 'NDV_2537', FALSE, 'GRP179756784694406');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000202', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000203', 'HL.703', 'HL.703', 4, 72, 0, 0, 0, 'TANG000030', 'DMP0000012', 'FAM', 'NDV_2537', FALSE, 'GRP179756784694406');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000203', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000204', 'HL.704', 'HL.704', 4, 72, 0, 0, 0, 'TANG000030', 'DMP0000012', 'FAM', 'NDV_2537', FALSE, 'GRP179756784694406');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000204', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000205', 'HL.705', 'HL.705', 4, 72, 0, 0, 0, 'TANG000030', 'DMP0000012', 'FAM', 'NDV_2537', FALSE, 'GRP179756784694406');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000205', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000206', 'HL.706', 'HL.706', 4, 72, 0, 0, 0, 'TANG000030', 'DMP0000012', 'FAM', 'NDV_2537', FALSE, 'GRP179756784694406');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000206', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000207', 'HL.707', 'HL.707', 4, 72, 0, 0, 0, 'TANG000030', 'DMP0000012', 'FAM', 'NDV_2537', FALSE, 'GRP179756784694406');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000207', 'TTDP03', now());
INSERT INTO danhmucphong (dmp_ma, dmp_ten, dmp_mota, dmp_icon, dmp_danhgia, ks_ma)
       VALUES ('DMP0000013', 'Executive Suite Giường Đôi', 'Suite 76 m² có sofa, phòng khách riêng, bồn tắm và tầm nhìn ra thiên nhiên xanh.', NULL, NULL, 'KS00000003');
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000208', 'Executive Suite Giường Đôi', NULL, 4, 76, 0, 0, 0, 'TANG000030', 'DMP0000013', 'EXE_SUI', 'NDV_2537', TRUE, 'GRP179756784695107');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000208', 'TTDP03', now());
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000179', 'https://booking-static.vinpearl.com/room_types/a56158ea53c4414f99db1864a9e6258c_1.jpg', TRUE, 0, 'Executive Suite Giường Đôi - ảnh 1', 'P0000208');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000180', 'https://booking-static.vinpearl.com/room_types/09eda50def004cf29c6abed4c2fc586a_2.jpg', FALSE, 1, 'Executive Suite Giường Đôi - ảnh 2', 'P0000208');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000181', 'https://booking-static.vinpearl.com/room_types/9cab054069da4944933053840cb654c3_3.jpg', FALSE, 2, 'Executive Suite Giường Đôi - ảnh 3', 'P0000208');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000182', 'https://booking-static.vinpearl.com/room_types/147463d995644031b06a6e608c784b11_4.jpg', FALSE, 3, 'Executive Suite Giường Đôi - ảnh 4', 'P0000208');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000183', 'https://booking-static.vinpearl.com/room_types/f9580e799cdb4455bef0c08262f97d1a_5.jpg', FALSE, 4, 'Executive Suite Giường Đôi - ảnh 5', 'P0000208');
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP001', 'P0000208', 'PHA6907065', NULL, FALSE, NULL, 0, 0);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP002', 'P0000208', 'PHA603C516', NULL, FALSE, NULL, 0, 1);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP003', 'P0000208', 'PHAF5ABAE8', NULL, FALSE, NULL, 0, 2);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP004', 'P0000208', 'PHA1CE33B8', NULL, FALSE, NULL, 0, 3);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP005', 'P0000208', 'PHA39F463C', NULL, FALSE, NULL, 0, 4);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP006', 'P0000208', 'PHADB2972E', NULL, FALSE, NULL, 0, 5);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP007', 'P0000208', 'PHAA3BBF86', NULL, FALSE, NULL, 0, 6);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP008', 'P0000208', 'PHA6C65A2D', NULL, FALSE, NULL, 0, 7);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP009', 'P0000208', 'PHA613B198', NULL, FALSE, NULL, 0, 8);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP010', 'P0000208', 'PHA0FC8011', NULL, FALSE, NULL, 0, 9);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP011', 'P0000208', 'PHAE519072', NULL, FALSE, NULL, 0, 10);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP012', 'P0000208', 'PHA6D96EE1', NULL, FALSE, NULL, 0, 11);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP013', 'P0000208', 'PHA683B064', NULL, FALSE, NULL, 0, 12);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP014', 'P0000208', 'PHA4A7347E', NULL, FALSE, NULL, 0, 13);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP015', 'P0000208', 'PHADE77804', NULL, FALSE, NULL, 0, 14);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP016', 'P0000208', 'PHA4CEFB1F', NULL, FALSE, NULL, 0, 15);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP017', 'P0000208', 'PHA6B9D856', NULL, FALSE, NULL, 0, 16);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP018', 'P0000208', 'PHAFCA85D5', NULL, FALSE, NULL, 0, 17);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP019', 'P0000208', 'PHA00F6474', NULL, FALSE, NULL, 0, 18);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP020', 'P0000208', 'PHAF19CB4B', NULL, FALSE, NULL, 0, 19);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNV001', 'P0000208', 'PHA59A1C12', NULL, FALSE, NULL, 0, 20);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNV002', 'P0000208', 'PHA402DA31', NULL, FALSE, NULL, 0, 21);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNV003', 'P0000208', 'PHADD6EBBC', NULL, FALSE, NULL, 0, 22);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000208', 'KG00000011', 6500000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 5, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000208', 'KG00000012', 3900000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 5, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000208', 'KG00000013', 3900000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 5, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000208', 'KG00000014', 3100000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 5, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000208', 'KG00000015', 4300000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 5, CURRENT_DATE);
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000209', 'HL.708', 'HL.708', 4, 76, 0, 0, 0, 'TANG000030', 'DMP0000013', 'EXE_SUI', 'NDV_2537', FALSE, 'GRP179756784695107');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000209', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000210', 'HL.709', 'HL.709', 4, 76, 0, 0, 0, 'TANG000030', 'DMP0000013', 'EXE_SUI', 'NDV_2537', FALSE, 'GRP179756784695107');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000210', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000211', 'HL.710', 'HL.710', 4, 76, 0, 0, 0, 'TANG000030', 'DMP0000013', 'EXE_SUI', 'NDV_2537', FALSE, 'GRP179756784695107');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000211', 'TTDP03', now());
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000212', 'HL.711', 'HL.711', 4, 76, 0, 0, 0, 'TANG000030', 'DMP0000013', 'EXE_SUI', 'NDV_2537', FALSE, 'GRP179756784695107');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000212', 'TTDP03', now());
INSERT INTO danhmucphong (dmp_ma, dmp_ten, dmp_mota, dmp_icon, dmp_danhgia, ks_ma)
       VALUES ('DMP0000014', 'Presidential Suite', 'Phòng Tổng thống 350 m² với phòng khách, phòng ăn, phòng làm việc, thư viện và phòng xông hơi, tầm nhìn toàn cảnh vịnh Hạ Long.', NULL, NULL, 'KS00000003');
INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ('P0000213', 'Presidential Suite', NULL, 8, 350, 0, 0, 0, 'TANG000031', 'DMP0000014', 'PRES_SUI', 'NDV_2537', TRUE, 'GRP179756784695808');
INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ('P0000213', 'TTDP03', now());
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000184', 'https://booking-static.vinpearl.com/room_types/174e962b22f147dda1ed07a8a31602ff_1-min.png', TRUE, 0, 'Presidential Suite - ảnh 1', 'P0000213');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000185', 'https://booking-static.vinpearl.com/room_types/ca49bda37d30408395a363d1e7b722d9_2-min.png', FALSE, 1, 'Presidential Suite - ảnh 2', 'P0000213');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000186', 'https://booking-static.vinpearl.com/room_types/8ad843d1432a4c6faeefeecba4a71895_VPRSHL%20Presidential%20Suite9-min.jpg', FALSE, 2, 'Presidential Suite - ảnh 3', 'P0000213');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000187', 'https://booking-static.vinpearl.com/room_types/ea6bb131de534aeaa9c50b1a9c78491e_VPRSHL%20Meeting5-min.jpg', FALSE, 3, 'Presidential Suite - ảnh 4', 'P0000213');
INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ('HP0000188', 'https://booking-static.vinpearl.com/room_types/91991d19277849ff8d52d68e0bbb9163_VPRSHL%20Presidential%20Suite6-min.jpg', FALSE, 4, 'Presidential Suite - ảnh 5', 'P0000213');
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP001', 'P0000213', 'PHA1D55F5E', NULL, FALSE, NULL, 0, 0);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP002', 'P0000213', 'PHA563FCF6', NULL, FALSE, NULL, 0, 1);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP003', 'P0000213', 'PHAC44030A', NULL, FALSE, NULL, 0, 2);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP004', 'P0000213', 'PHAAD03F6C', NULL, FALSE, NULL, 0, 3);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP005', 'P0000213', 'PHA822C609', NULL, FALSE, NULL, 0, 4);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP006', 'P0000213', 'PHA5087E50', NULL, FALSE, NULL, 0, 5);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP007', 'P0000213', 'PHA50245A2', NULL, FALSE, NULL, 0, 6);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP008', 'P0000213', 'PHA0222BA7', NULL, FALSE, NULL, 0, 7);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP009', 'P0000213', 'PHA8F84581', NULL, FALSE, NULL, 0, 8);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP010', 'P0000213', 'PHAE67F087', NULL, FALSE, NULL, 0, 9);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP011', 'P0000213', 'PHA4A59B09', NULL, FALSE, NULL, 0, 10);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP012', 'P0000213', 'PHAFB64690', NULL, FALSE, NULL, 0, 11);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP013', 'P0000213', 'PHA922C8A9', NULL, FALSE, NULL, 0, 12);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP014', 'P0000213', 'PHAD99470D', NULL, FALSE, NULL, 0, 13);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP015', 'P0000213', 'PHA3B89710', NULL, FALSE, NULL, 0, 14);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP016', 'P0000213', 'PHA5D45DB8', NULL, FALSE, NULL, 0, 15);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP017', 'P0000213', 'PHA39F18A5', NULL, FALSE, NULL, 0, 16);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP018', 'P0000213', 'PHA3EE6977', NULL, FALSE, NULL, 0, 17);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP019', 'P0000213', 'PHA3E9448A', NULL, FALSE, NULL, 0, 18);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNP020', 'P0000213', 'PHAEAD0398', NULL, FALSE, NULL, 0, 19);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNV001', 'P0000213', 'PHA7D4C164', NULL, FALSE, NULL, 0, 20);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNV002', 'P0000213', 'PHAE7648BC', NULL, FALSE, NULL, 0, 21);
INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ('TNV003', 'P0000213', 'PHAF949B6F', NULL, FALSE, NULL, 0, 22);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000213', 'KG00000011', 24000000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 1, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000213', 'KG00000012', 14500000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 1, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000213', 'KG00000013', 14500000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 1, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000213', 'KG00000014', 11500000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 1, CURRENT_DATE);
INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ('P0000213', 'KG00000015', 15500000, 'MẶC ĐỊNH', '2026-12-18', '2027-06-16', 1, CURRENT_DATE);
COMMIT;
