-- ===========================================================================
-- CƠ SỞ DỮ LIỆU CỤM KHÁCH SẠN
-- Hệ thống : Nền tảng đặt phòng và quản lý khách sạn trực tuyến
-- Phạm vi  : 72 bảng thuộc actor Khách sạn (mục 5.3 của báo cáo) và bảng
--            phụ trợ lichtrinh (bắt buộc cho khoá ngoại hoadonkhachsan).
-- Nguồn    : PostgreSQL 18.6 - cơ sở dữ liệu ThuongMaiDienTuDuLich
-- Ngày xuất: 19/12/2026
-- Mã hoá   : UTF-8
--
-- Thống kê : 73 bảng, 505 cột, 73 khoá chính, 5 ràng buộc duy nhất,
--            77 ràng buộc CHECK, 104 khoá ngoại, 102 chỉ mục,
--            3 sequence, 1 hàm + 1 trigger, 58 chú thích.
--
-- Cách đọc : mỗi bảng là một câu lệnh CREATE TABLE, bên trong liệt kê cột
--            (tên, kiểu, NOT NULL, DEFAULT) rồi tới các CONSTRAINT: khoá
--            chính, duy nhất, CHECK và khoá ngoại (FOREIGN KEY ...
--            REFERENCES ... ON UPDATE/ON DELETE).
--
-- Thứ tự   : bảng được tạo theo thứ tự phụ thuộc khoá ngoại - bảng được
--            tham chiếu luôn đứng trước, nên chạy từ trên xuống là được.
--            Số hiệu "Bảng 5-x" giúp đối chiếu với chương 5 của báo cáo.
--
-- Cách dùng: psql -U postgres -d <ten_csdl> -f CSDL_CumKhachSan.sql
-- ===========================================================================

-- Tất cả đối tượng nằm trong schema public
SET search_path = public;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;

-- ---------------------------------------------------------------------------
-- MỤC LỤC CÁC BẢNG (theo chương 5 của báo cáo)
-- ---------------------------------------------------------------------------
-- 5.3.1 Các bảng danh mục dùng chung (7 bảng)
--     tinh, xa, dia_chi, nganhang, nganhdichvu, santhuongmaidientudulich,
--     phuongthucthanhtoan
--
-- 5.3.2 Cấu trúc khách sạn (17 bảng)
--     khachsan, khu, tang, phong, loaiphong, danhmucphong, gia_phong,
--     phichieckhausan, hinhanhkhachsan, hinhanhphong, tien_nghi, tiennghi_phong,
--     phong_khung_gio, trang_thai_phong, chi_tiet_tt_phong, phong_da_dat,
--     phong_ton_ngay
--
-- 5.3.3 Dịch vụ khách sạn (9 bảng)
--     dichvuks, danhmucdichvuks, loaidichvuks, gia_dich_vu, dichvuks_hinhanh,
--     dichvuks_khu, dichvutonngay, checkin_dvks, chitiethd_dvks
--
-- 5.3.4 Đặt phòng, hoá đơn và thanh toán (18 bảng)
--     hoadonkhachsan, chitiethd_phong, chitiettrangthai_hdks, checkin_hdks,
--     checkin_khach, trangthaidon, trang_thai_duyet_phong,
--     chi_tiet_tt_duyet_phong, lan_thanh_toan, thanhtoan_hdks, thanhtoan_phisan,
--     phuphi_hdks, phuphihuydonks, hoantien_ks, minhchungsuco_ks,
--     yeucauxulysuco_ks, webhook_sepay_log, thongtinnhantien_khachsan
--
-- 5.3.5 Khách hàng và đánh giá (8 bảng)
--     khachhang, khachhang_theodoi_khachsan, danhgiakhachsan, danhgiaphong,
--     danhgiadichvuks, hinhanhdanhgiakhachsan, hinhanhdanhgiaphong,
--     hinhanhdanhgiadichvuks
--
-- 5.3.6 Khuyến mại (3 bảng)
--     magiamgiakhachsan, magiamgiasan, chitietkhomgg_khachsan
--
-- 5.3.7 Kiến nghị (5 bảng)
--     kiennghi, kiennghi_hinhanh, kiennghi_tepdinhkem, kiennghi_traodoi,
--     trang_thai_kien_nghi
--
-- 5.3.8 Thông báo (5 bảng)
--     thongbao_admin, thongbao_admin_hinhanh, thongbao_admin_ks,
--     thongbao_admin_tepdinhkem, thongbao_ks
--
-- Bảng phụ trợ: lichtrinh

-- ---------------------------------------------------------------------------
-- Bảng 5-27: loaidichvuks
-- Loại dịch vụ khách sạn (loaidichvuks). Loại dịch vụ dùng chung để phân
-- nhóm dịch vụ khách sạn.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS loaidichvuks (
    ldvks_ma    varchar(10)  NOT NULL,
    ldvks_ten   varchar(50)  NOT NULL,
    ldvks_mota  text,
    CONSTRAINT loaidichvuks_pkey PRIMARY KEY (ldvks_ma)
);

-- ---------------------------------------------------------------------------
-- Bảng 5-12: loaiphong
-- Loại phòng (loaiphong). Danh mục loại phòng dùng chung (Standard, Deluxe,
-- Suite...).
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS loaiphong (
    lp_ma    varchar(10)  NOT NULL,
    lp_ten   varchar(50)  NOT NULL,
    lp_mota  text,
    CONSTRAINT loaiphong_pkey PRIMARY KEY (lp_ma)
);

-- ---------------------------------------------------------------------------
-- Bảng 5-4: nganhang
-- Ngân hàng (nganhang). Danh mục ngân hàng dùng cho tài khoản nhận tiền và
-- tạo mã QR thanh toán.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS nganhang (
    nhg_ma    varchar(10)  NOT NULL,
    nhg_ten   varchar(50)  NOT NULL,
    nhg_logo  text,
    nhg_bin   varchar(6),
    CONSTRAINT nganhang_pkey PRIMARY KEY (nhg_ma),
    CONSTRAINT chk_nhg_bin CHECK ((nhg_bin IS NULL) OR ((nhg_bin)::text ~ '^[0-9]{6}$'::text))
);

-- ---------------------------------------------------------------------------
-- Bảng 5-5: nganhdichvu
-- Ngành dịch vụ (nganhdichvu). Danh mục ngành dịch vụ có phân cấp cha –
-- con, dùng để phân loại khách sạn và dịch vụ.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS nganhdichvu (
    ndv_ma    varchar(10)  NOT NULL,
    ndv_ten   varchar(50)  NOT NULL,
    ndv_mota  text,
    ndv_icon  text,
    ndv_cha   varchar(10),
    CONSTRAINT nganhdichvu_pkey PRIMARY KEY (ndv_ma),
    CONSTRAINT nganhdichvu_ndv_cha_fkey
        FOREIGN KEY (ndv_cha)
        REFERENCES nganhdichvu (ndv_ma)
        ON UPDATE CASCADE ON DELETE SET NULL
);

-- ---------------------------------------------------------------------------
-- Bảng 5-7: phuongthucthanhtoan
-- Phương thức thanh toán (phuongthucthanhtoan). Danh mục phương thức thanh
-- toán áp dụng cho hoá đơn khách sạn.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS phuongthucthanhtoan (
    pttt_ma   varchar(10)  NOT NULL,
    pttt_ten  varchar(50)  NOT NULL,
    CONSTRAINT phuongthucthanhtoan_pkey PRIMARY KEY (pttt_ma)
);

-- ---------------------------------------------------------------------------
-- Bảng 5-6: santhuongmaidientudulich
-- Sàn thương mại điện tử du lịch (santhuongmaidientudulich). Tài khoản sàn
-- quản trị hệ thống (vai trò admin).
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS santhuongmaidientudulich (
    stmdtl_ma        varchar(10)   NOT NULL,
    stmdtl_ten       varchar(50)   NOT NULL,
    stmdtl_sdt       varchar(14),
    stmdtl_email     varchar(100),
    stmdtl_hashpass  text          NOT NULL,
    CONSTRAINT santhuongmaidientudulich_pkey PRIMARY KEY (stmdtl_ma),
    CONSTRAINT chk_san_email CHECK ((stmdtl_email IS NULL) OR ((stmdtl_email)::text ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'::text)),
    CONSTRAINT chk_san_sdt CHECK ((stmdtl_sdt IS NULL) OR ((stmdtl_sdt)::text ~ '^[0-9+\-]{9,14}$'::text))
);

-- ---------------------------------------------------------------------------
-- Bảng 5-18: tien_nghi
-- Tiện nghi (tien_nghi). Danh mục tiện nghi dùng chung (wifi, điều hoà, bể
-- bơi...).
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS tien_nghi (
    tn_ma       varchar(10)  NOT NULL,
    tn_ten      varchar(50)  NOT NULL,
    tn_mota     text,
    tn_danhgia  integer,
    CONSTRAINT tien_nghi_pkey PRIMARY KEY (tn_ma),
    CONSTRAINT chk_tn_dg CHECK ((tn_danhgia IS NULL) OR ((tn_danhgia >= 1) AND (tn_danhgia <= 5)))
);

-- ---------------------------------------------------------------------------
-- Bảng 5-1: tinh
-- Tỉnh/thành phố (tinh). Danh mục tỉnh, thành phố trực thuộc trung ương
-- dùng cho địa chỉ khách sạn và khách hàng.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS tinh (
    th_ma   varchar(10)  NOT NULL,
    th_ten  varchar(50)  NOT NULL,
    th_gps  text,
    CONSTRAINT tinh_pkey PRIMARY KEY (th_ma)
);

-- ---------------------------------------------------------------------------
-- Bảng 5-40: trang_thai_duyet_phong
-- Trạng thái duyệt phòng (trang_thai_duyet_phong). Danh mục trạng thái
-- duyệt phòng do khách sạn gửi sàn.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS trang_thai_duyet_phong (
    ttdp_ma   varchar(10)  NOT NULL,
    ttdp_ten  varchar(50)  NOT NULL,
    CONSTRAINT trang_thai_duyet_phong_pkey PRIMARY KEY (ttdp_ma)
);

-- ---------------------------------------------------------------------------
-- Bảng 5-67: trang_thai_kien_nghi
-- Trạng thái kiến nghị (trang_thai_kien_nghi). Danh mục trạng thái xử lý
-- kiến nghị.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS trang_thai_kien_nghi (
    ttkn_ma   varchar(10)  NOT NULL,
    ttkn_ten  varchar(50)  NOT NULL,
    CONSTRAINT trang_thai_kien_nghi_pkey PRIMARY KEY (ttkn_ma)
);

-- ---------------------------------------------------------------------------
-- Bảng 5-21: trang_thai_phong
-- Trạng thái phòng (trang_thai_phong). Danh mục trạng thái phòng theo thời
-- gian (trống, đang ở, bảo trì...).
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS trang_thai_phong (
    ttp_ma   varchar(10)  NOT NULL,
    ttp_ten  varchar(50)  NOT NULL,
    CONSTRAINT trang_thai_phong_pkey PRIMARY KEY (ttp_ma)
);

-- ---------------------------------------------------------------------------
-- Bảng 5-39: trangthaidon
-- Trạng thái đơn (trangthaidon). Danh mục trạng thái của đơn/hoá đơn.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS trangthaidon (
    ttd_ma    varchar(10)  NOT NULL,
    ttd_ten   varchar(50)  NOT NULL,
    ttd_mota  text,
    CONSTRAINT trangthaidon_pkey PRIMARY KEY (ttd_ma)
);

-- ---------------------------------------------------------------------------
-- Bảng 5-50: webhook_sepay_log
-- Log webhook SePay (webhook_sepay_log). Nhật ký webhook thanh toán gửi về
-- từ SePay để đối soát giao dịch.
-- ---------------------------------------------------------------------------

CREATE SEQUENCE IF NOT EXISTS webhook_sepay_log_whl_id_seq;

CREATE TABLE IF NOT EXISTS webhook_sepay_log (
    whl_id         bigint         NOT NULL DEFAULT nextval('webhook_sepay_log_whl_id_seq'),
    whl_sepay_id   bigint,
    whl_ks_ma      varchar(10),
    whl_nhg_ma     varchar(10),
    whl_noidung    text,
    whl_sotien     numeric(15,2),
    whl_ketqua     varchar(20)    NOT NULL,
    whl_body       jsonb          NOT NULL,
    whl_nhanluc    timestamptz    NOT NULL DEFAULT now(),
    whl_stmdtl_ma  varchar(10),
    CONSTRAINT webhook_sepay_log_pkey PRIMARY KEY (whl_id),
    CONSTRAINT webhook_sepay_log_whl_sepay_id_key UNIQUE (whl_sepay_id)
);

ALTER SEQUENCE webhook_sepay_log_whl_id_seq OWNED BY webhook_sepay_log.whl_id;

-- ---------------------------------------------------------------------------
-- Bảng 5-61: magiamgiasan
-- Mã giảm giá sàn (magiamgiasan). Mã giảm giá do sàn phát hành, áp dụng cho
-- hoá đơn khách sạn.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS magiamgiasan (
    mgg_san_ma                     varchar(10)    NOT NULL,
    mgg_san_ten                    varchar(50)    NOT NULL,
    mgg_san_mota                   text,
    mgg_san_hinhanh                text,
    mgg_san_trangthai              boolean,
    mgg_san_thoidiembatdau         timestamp,
    mgg_san_thoidiemketthuc        timestamp,
    mgg_san_giatridontoithieu      numeric(15,2),
    mgg_san_soluongconlai          integer,
    mgg_san_phantramgiam           numeric(5,2),
    stmdtl_ma                      varchar(10)    NOT NULL,
    mgg_san_soluongbandau          integer,
    mgg_san_sotiengiamtoidamoilan  numeric(15,2),
    CONSTRAINT magiamgiasan_pkey PRIMARY KEY (mgg_san_ma),
    CONSTRAINT chk_mgg_san_pct CHECK ((mgg_san_phantramgiam IS NULL) OR ((mgg_san_phantramgiam >= (0)::numeric) AND (mgg_san_phantramgiam <= (100)::numeric))),
    CONSTRAINT chk_mgg_san_sl CHECK ((mgg_san_soluongconlai IS NULL) OR (mgg_san_soluongconlai >= 0)),
    CONSTRAINT chk_mgg_san_tg CHECK ((mgg_san_thoidiemketthuc IS NULL) OR (mgg_san_thoidiembatdau IS NULL) OR (mgg_san_thoidiemketthuc >= mgg_san_thoidiembatdau)),
    CONSTRAINT magiamgiasan_mgg_san_soluongbandau_check CHECK (mgg_san_soluongbandau > 0),
    CONSTRAINT magiamgiasan_stmdtl_ma_fkey
        FOREIGN KEY (stmdtl_ma)
        REFERENCES santhuongmaidientudulich (stmdtl_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------------
-- Bảng 5-15: phichieckhausan
-- Phí chiết khấu khách sạn (phichieckhausan). Tỷ lệ chiết khấu sàn thu theo
-- ngành dịch vụ của khách sạn, thay đổi theo thời điểm.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS phichieckhausan (
    pcks_thoidiem  timestamp     NOT NULL,
    pcks_phantram  numeric(5,2),
    ndv_ma         varchar(10)   NOT NULL,
    stmdtl_ma      varchar(10)   NOT NULL,
    CONSTRAINT phichieckhausan_pkey PRIMARY KEY (pcks_thoidiem, ndv_ma, stmdtl_ma),
    CONSTRAINT chk_pcks_pct CHECK ((pcks_phantram IS NULL) OR ((pcks_phantram >= (0)::numeric) AND (pcks_phantram <= (100)::numeric))),
    CONSTRAINT phichieckhausan_ndv_ma_fkey
        FOREIGN KEY (ndv_ma)
        REFERENCES nganhdichvu (ndv_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT phichieckhausan_stmdtl_ma_fkey
        FOREIGN KEY (stmdtl_ma)
        REFERENCES santhuongmaidientudulich (stmdtl_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------------
-- Bảng 5-68: thongbao_admin
-- Thông báo từ sàn (thongbao_admin). Thông báo do sàn gửi tới khách sạn.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS thongbao_admin (
    tba_ma        varchar(10)   NOT NULL,
    tba_tieude    varchar(200)  NOT NULL,
    tba_noidung   text          NOT NULL,
    tba_thoidiem  timestamptz   NOT NULL DEFAULT now(),
    stmdtl_ma     varchar(10)   NOT NULL,
    CONSTRAINT thongbao_admin_pkey PRIMARY KEY (tba_ma),
    CONSTRAINT thongbao_admin_stmdtl_ma_fkey
        FOREIGN KEY (stmdtl_ma)
        REFERENCES santhuongmaidientudulich (stmdtl_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-2: xa
-- Xã/phường (xa). Danh mục xã, phường trực thuộc tỉnh/thành phố.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS xa (
    xa_ma   varchar(10)  NOT NULL,
    xa_ten  varchar(50)  NOT NULL,
    xa_gps  text,
    th_ma   varchar(10)  NOT NULL,
    CONSTRAINT xa_pkey PRIMARY KEY (xa_ma),
    CONSTRAINT xa_th_ma_fkey
        FOREIGN KEY (th_ma)
        REFERENCES tinh (th_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------------
-- Bảng 5-3: dia_chi
-- Địa chỉ (dia_chi). Địa chỉ chi tiết (số nhà, đường, toạ độ GPS) của khách
-- sạn và khách hàng.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS dia_chi (
    dc_ma    varchar(10)  NOT NULL,
    dc_mota  text,
    dc_gps   text,
    xa_ma    varchar(10)  NOT NULL,
    CONSTRAINT dia_chi_pkey PRIMARY KEY (dc_ma),
    CONSTRAINT dia_chi_xa_ma_fkey
        FOREIGN KEY (xa_ma)
        REFERENCES xa (xa_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------------
-- Bảng 5-69: thongbao_admin_hinhanh
-- Hình ảnh thông báo sàn (thongbao_admin_hinhanh). Ảnh đính kèm của thông
-- báo sàn gửi khách sạn.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS thongbao_admin_hinhanh (
    tbah_ma       varchar(10)  NOT NULL,
    tbah_link     text         NOT NULL,
    tbah_mota     text,
    tbah_sothutu  integer,
    tba_ma        varchar(10)  NOT NULL,
    CONSTRAINT thongbao_admin_hinhanh_pkey PRIMARY KEY (tbah_ma),
    CONSTRAINT thongbao_admin_hinhanh_tba_ma_fkey
        FOREIGN KEY (tba_ma)
        REFERENCES thongbao_admin (tba_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-71: thongbao_admin_tepdinhkem
-- Tệp đính kèm thông báo sàn (thongbao_admin_tepdinhkem). Tệp đính kèm của
-- thông báo sàn gửi khách sạn.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS thongbao_admin_tepdinhkem (
    tbat_ma         varchar(10)   NOT NULL,
    tbat_ten        text          NOT NULL,
    tbat_link       text          NOT NULL,
    tbat_mime       varchar(100),
    tbat_kichthuoc  integer,
    tbat_thoidiem   timestamptz   NOT NULL DEFAULT now(),
    tba_ma          varchar(10)   NOT NULL,
    CONSTRAINT thongbao_admin_tepdinhkem_pkey PRIMARY KEY (tbat_ma),
    CONSTRAINT thongbao_admin_tepdinhkem_tba_ma_fkey
        FOREIGN KEY (tba_ma)
        REFERENCES thongbao_admin (tba_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-52: khachhang
-- Khách hàng (khachhang). Tài khoản và hồ sơ khách hàng đặt phòng.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS khachhang (
    kh_ma        varchar(10)   NOT NULL,
    kh_ten       varchar(50)   NOT NULL,
    kh_sdt       varchar(14),
    kh_gioitinh  boolean,
    kh_ngaysinh  date,
    kh_hashpass  text          NOT NULL,
    dc_ma        varchar(10),
    kh_email     varchar(100),
    CONSTRAINT khachhang_pkey PRIMARY KEY (kh_ma),
    CONSTRAINT chk_kh_email CHECK ((kh_email IS NULL) OR ((kh_email)::text ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'::text)),
    CONSTRAINT chk_kh_sdt CHECK ((kh_sdt IS NULL) OR ((kh_sdt)::text ~ '^[0-9+\-]{9,14}$'::text)),
    CONSTRAINT khachhang_dc_ma_fkey
        FOREIGN KEY (dc_ma)
        REFERENCES dia_chi (dc_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------------
-- Bảng 5-8: khachsan
-- Khách sạn (khachsan). Thông tin tài khoản và hồ sơ của từng khách sạn
-- trong hệ thống.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS khachsan (
    ks_ma        varchar(10)   NOT NULL,
    ks_ten       varchar(50)   NOT NULL,
    ks_sdt       varchar(14),
    ks_ts_tang   integer,
    ks_ts_phong  integer,
    ks_danhgia   numeric(3,2),
    ks_email     varchar(100),
    ks_hashpass  text          NOT NULL,
    ks_theodoi   integer       DEFAULT 0,
    dc_ma        varchar(10),
    CONSTRAINT khachsan_pkey PRIMARY KEY (ks_ma),
    CONSTRAINT chk_ks_dg CHECK ((ks_danhgia IS NULL) OR ((ks_danhgia >= (0)::numeric) AND (ks_danhgia <= (5)::numeric))),
    CONSTRAINT chk_ks_email CHECK ((ks_email IS NULL) OR ((ks_email)::text ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'::text)),
    CONSTRAINT chk_ks_phong CHECK ((ks_ts_phong IS NULL) OR (ks_ts_phong >= 0)),
    CONSTRAINT chk_ks_sdt CHECK ((ks_sdt IS NULL) OR ((ks_sdt)::text ~ '^[0-9+\-]{9,14}$'::text)),
    CONSTRAINT chk_ks_tang CHECK ((ks_ts_tang IS NULL) OR (ks_ts_tang >= 0)),
    CONSTRAINT chk_ks_td CHECK (ks_theodoi >= 0),
    CONSTRAINT khachsan_dc_ma_fkey
        FOREIGN KEY (dc_ma)
        REFERENCES dia_chi (dc_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------------
-- Bảng 5-26: danhmucdichvuks
-- Danh mục dịch vụ khách sạn (danhmucdichvuks). Danh mục hiển thị dịch vụ
-- theo nhu cầu của khách.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS danhmucdichvuks (
    dmdvks_ma       varchar(10)  NOT NULL,
    dmdvks_ten      varchar(50)  NOT NULL,
    dmdvks_icon     text,
    dmdvks_mota     text,
    dmdvks_danhgia  integer,
    ks_ma           varchar(10)  NOT NULL,
    CONSTRAINT danhmucdichvuks_pkey PRIMARY KEY (dmdvks_ma),
    CONSTRAINT chk_dmdvks_dg CHECK ((dmdvks_danhgia IS NULL) OR ((dmdvks_danhgia >= 1) AND (dmdvks_danhgia <= 5))),
    CONSTRAINT danhmucdichvuks_ks_ma_fkey
        FOREIGN KEY (ks_ma)
        REFERENCES khachsan (ks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-13: danhmucphong
-- Danh mục phòng (danhmucphong). Danh mục hiển thị phòng theo nhu cầu
-- (phòng gia đình, phòng view biển...).
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS danhmucphong (
    dmp_ma       varchar(10)  NOT NULL,
    dmp_ten      varchar(50)  NOT NULL,
    dmp_mota     text,
    dmp_icon     text,
    dmp_danhgia  integer,
    ks_ma        varchar(10)  NOT NULL,
    CONSTRAINT danhmucphong_pkey PRIMARY KEY (dmp_ma),
    CONSTRAINT chk_dmphong_dg CHECK ((dmp_danhgia IS NULL) OR ((dmp_danhgia >= 1) AND (dmp_danhgia <= 5))),
    CONSTRAINT danhmucphong_ks_ma_fkey
        FOREIGN KEY (ks_ma)
        REFERENCES khachsan (ks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-16: hinhanhkhachsan
-- Hình ảnh khách sạn (hinhanhkhachsan). Thư viện ảnh của khách sạn.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS hinhanhkhachsan (
    haks_ma        varchar(10)  NOT NULL,
    haks_link      text,
    haks_anhchinh  boolean,
    haks_mota      text,
    haks_sothutu   integer,
    ks_ma          varchar(10)  NOT NULL,
    CONSTRAINT hinhanhkhachsan_pkey PRIMARY KEY (haks_ma),
    CONSTRAINT hinhanhkhachsan_ks_ma_fkey
        FOREIGN KEY (ks_ma)
        REFERENCES khachsan (ks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-53: khachhang_theodoi_khachsan
-- Khách hàng theo dõi khách sạn (khachhang_theodoi_khachsan). Bảng nối
-- khách hàng theo dõi khách sạn.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS khachhang_theodoi_khachsan (
    kh_ma  varchar(10)  NOT NULL,
    ks_ma  varchar(10)  NOT NULL,
    CONSTRAINT khachhang_theodoi_khachsan_pkey PRIMARY KEY (kh_ma, ks_ma),
    CONSTRAINT khachhang_theodoi_khachsan_kh_ma_fkey
        FOREIGN KEY (kh_ma)
        REFERENCES khachhang (kh_ma)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT khachhang_theodoi_khachsan_ks_ma_fkey
        FOREIGN KEY (ks_ma)
        REFERENCES khachsan (ks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-9: khu
-- Khu (khu). Khu chức năng trong khách sạn (khu A, khu B, khu villa...).
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS khu (
    khu_ma    varchar(10)  NOT NULL,
    khu_ten   varchar(50)  NOT NULL,
    khu_mota  text,
    ks_ma     varchar(10)  NOT NULL,
    CONSTRAINT khu_pkey PRIMARY KEY (khu_ma),
    CONSTRAINT khu_ks_ma_fkey
        FOREIGN KEY (ks_ma)
        REFERENCES khachsan (ks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-63: kiennghi
-- Kiến nghị (kiennghi). Kiến nghị/không hài lòng do khách sạn gửi sàn.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS kiennghi (
    kn_ma            varchar(10)   NOT NULL,
    kn_tieude        varchar(200)  NOT NULL,
    kn_thoidiem      timestamptz   NOT NULL DEFAULT now(),
    kn_capnhat       timestamptz   NOT NULL DEFAULT now(),
    kn_lanxem_ks     timestamptz,
    kn_lanxem_admin  timestamptz,
    ttkn_ma          varchar(10)   NOT NULL,
    ks_ma            varchar(10)   NOT NULL,
    CONSTRAINT kiennghi_pkey PRIMARY KEY (kn_ma),
    CONSTRAINT kiennghi_tieude_check CHECK ((char_length(btrim((kn_tieude)::text)) >= 5) AND (char_length(btrim((kn_tieude)::text)) <= 200)),
    CONSTRAINT kiennghi_ks_ma_fkey
        FOREIGN KEY (ks_ma)
        REFERENCES khachsan (ks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT kiennghi_ttkn_ma_fkey
        FOREIGN KEY (ttkn_ma)
        REFERENCES trang_thai_kien_nghi (ttkn_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------------
-- Bảng 5-42: lan_thanh_toan
-- Lần thanh toán (lan_thanh_toan). Lệnh giữ chỗ/thanh toán do khách tạo,
-- theo dõi hạn và trạng thái thanh toán.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS lan_thanh_toan (
    ltt_ma          varchar(10)    NOT NULL,
    ks_ma           varchar(10)    NOT NULL,
    ltt_nhg_ma      varchar(10)    NOT NULL,
    ltt_sotaikhoan  varchar(19)    NOT NULL,
    hdks_ma         varchar(10),
    ltt_sotien      numeric(15,2)  NOT NULL,
    ltt_noidung     varchar(30)    NOT NULL,
    ltt_tenkhach    varchar(50),
    ltt_sdt         varchar(14),
    ltt_mota        varchar(200),
    ltt_han         timestamp      NOT NULL,
    ltt_trangthai   varchar(20)    NOT NULL DEFAULT 'DANG_GIU',
    ltt_thoidiemtt  timestamp,
    ltt_sotiennhan  numeric(15,2),
    ltt_sepay_id    bigint,
    ltt_ghichu      varchar(500),
    ltt_xulyluc     timestamptz,
    ltt_taoluc      timestamptz    NOT NULL DEFAULT now(),
    CONSTRAINT lan_thanh_toan_pkey PRIMARY KEY (ltt_ma),
    CONSTRAINT lan_thanh_toan_ma_chk CHECK ((ltt_ma)::text ~ '^TT[0-9]{8}$'::text),
    CONSTRAINT lan_thanh_toan_noidung_chk CHECK ((ltt_noidung)::text ~~ ((ltt_ma)::text || ' %'::text)),
    CONSTRAINT lan_thanh_toan_sotien_chk CHECK (ltt_sotien > (0)::numeric),
    CONSTRAINT lan_thanh_toan_sotiennhan_chk CHECK ((ltt_sotiennhan IS NULL) OR (ltt_sotiennhan >= (0)::numeric)),
    CONSTRAINT lan_thanh_toan_trangthai_chk CHECK ((ltt_trangthai)::text = ANY ((ARRAY['DANG_GIU'::character varying, 'DA_THANH_TOAN'::character varying, 'DA_HUY'::character varying, 'HET_HAN'::character varying, 'TRA_TRE'::character varying, 'DA_HOAN_TIEN'::character varying, 'BO_QUA'::character varying])::text[])),
    CONSTRAINT lan_thanh_toan_ks_ma_fkey
        FOREIGN KEY (ks_ma)
        REFERENCES khachsan (ks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT lan_thanh_toan_nhg_ma_fkey
        FOREIGN KEY (ltt_nhg_ma)
        REFERENCES nganhang (nhg_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------------
-- Bảng phụ trợ: lichtrinh (không thuộc 72 bảng ở chương 5)
-- Lịch trình của khách hàng; bảng phụ trợ bắt buộc phải có vì
-- hoadonkhachsan.lt_ma tham chiếu tới.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS lichtrinh (
    lt_ma                     varchar(10)    NOT NULL,
    lt_ten                    varchar(50)    NOT NULL,
    lt_hinhanh                text,
    lt_thoigianbatdau         date,
    lt_thoigianketthuc        date,
    lt_ghichu                 text,
    lt_tongtiendichvu         numeric(15,2),
    lt_tongtienchieckhau      numeric(15,2),
    lt_tongtienphuphi         numeric(15,2),
    lt_tongtiengiamgiasan     numeric(15,2),
    lt_tongtiengiamgiadichvu  numeric(15,2),
    lt_tongtienthanhtoan      numeric(15,2),
    kh_ma                     varchar(10)    NOT NULL,
    CONSTRAINT lichtrinh_pkey PRIMARY KEY (lt_ma),
    CONSTRAINT chk_lt_tg CHECK ((lt_thoigianketthuc IS NULL) OR (lt_thoigianbatdau IS NULL) OR (lt_thoigianketthuc >= lt_thoigianbatdau)),
    CONSTRAINT lichtrinh_kh_ma_fkey
        FOREIGN KEY (kh_ma)
        REFERENCES khachhang (kh_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------------
-- Bảng 5-60: magiamgiakhachsan
-- Mã giảm giá khách sạn (magiamgiakhachsan). Mã giảm giá do khách sạn phát
-- hành cho khách đặt phòng.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS magiamgiakhachsan (
    mgg_ks_ma                   varchar(10)    NOT NULL,
    mgg_ks_ten                  varchar(50)    NOT NULL,
    mgg_ks_trangthai            boolean,
    mgg_ks_hinhanh              text,
    mgg_ks_mota                 text,
    mgg_ks_thoigianbatdau       timestamp,
    mgg_ks_thoigianketthuc      timestamp,
    mgg_ks_soluongbandau        integer,
    mgg_ks_giatritoithieu       numeric(15,2),
    mgg_ks_tiengiamtoidamoilan  numeric(15,2),
    mgg_ks_phantram             numeric(5,2),
    ks_ma                       varchar(10)    NOT NULL,
    mgg_ks_soluongconlai        integer,
    CONSTRAINT magiamgiakhachsan_pkey PRIMARY KEY (mgg_ks_ma),
    CONSTRAINT chk_mgg_ks_pct CHECK ((mgg_ks_phantram IS NULL) OR ((mgg_ks_phantram >= (0)::numeric) AND (mgg_ks_phantram <= (100)::numeric))),
    CONSTRAINT chk_mgg_ks_sl CHECK ((mgg_ks_soluongbandau IS NULL) OR (mgg_ks_soluongbandau >= 0)),
    CONSTRAINT chk_mgg_ks_tg CHECK ((mgg_ks_thoigianketthuc IS NULL) OR (mgg_ks_thoigianbatdau IS NULL) OR (mgg_ks_thoigianketthuc >= mgg_ks_thoigianbatdau)),
    CONSTRAINT magiamgiakhachsan_mgg_ks_soluongbandau_check CHECK (mgg_ks_soluongbandau > 0),
    CONSTRAINT magiamgiakhachsan_ks_ma_fkey
        FOREIGN KEY (ks_ma)
        REFERENCES khachsan (ks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-20: phong_khung_gio
-- Khung giờ phòng (phong_khung_gio). Khung giờ nhận/trả phòng và đơn vị bán
-- (theo giờ, theo ngày).
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS phong_khung_gio (
    kg_ma        varchar(10)  NOT NULL,
    kg_ten       varchar(50)  NOT NULL,
    kg_checkin   time,
    kg_checkout  time,
    ks_ma        varchar(10),
    CONSTRAINT phong_khung_gio_pkey PRIMARY KEY (kg_ma),
    CONSTRAINT phong_khung_gio_ks_ma_fkey
        FOREIGN KEY (ks_ma)
        REFERENCES khachsan (ks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-46: phuphihuydonks
-- Phụ phí huỷ đơn (phuphihuydonks). Quy định phụ phí khi khách huỷ đơn theo
-- mốc thời gian.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS phuphihuydonks (
    pphd_ks_ma           varchar(10)   NOT NULL,
    pphd_ks_ten          varchar(50)   NOT NULL,
    pphd_ks_thoigian     time,
    pphd_ks_mota         text,
    pphd_ks_phantram     numeric(5,2),
    pphd_ks_thoigiandoi  time,
    ks_ma                varchar(10)   NOT NULL,
    CONSTRAINT phuphihuydonks_pkey PRIMARY KEY (pphd_ks_ma),
    CONSTRAINT chk_pphd_ks_pct CHECK ((pphd_ks_phantram IS NULL) OR ((pphd_ks_phantram >= (0)::numeric) AND (pphd_ks_phantram <= (100)::numeric))),
    CONSTRAINT phuphihuydonks_ks_ma_fkey
        FOREIGN KEY (ks_ma)
        REFERENCES khachsan (ks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-44: thanhtoan_phisan
-- Thanh toán phí sàn (thanhtoan_phisan). Khoản phí sàn khách sạn phải trả
-- theo kỳ và giao dịch thanh toán tương ứng.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS thanhtoan_phisan (
    ttps_ma           varchar(10)    NOT NULL,
    stmdtl_ma         varchar(10)    NOT NULL,
    ks_ma             varchar(10)    NOT NULL,
    ttps_ky           varchar(7)     NOT NULL,
    ttps_tungay       date           NOT NULL,
    ttps_denngay      date           NOT NULL,
    ttps_nhg_ma       varchar(10),
    ttps_sotaikhoan   varchar(15),
    ttps_chutaikhoan  varchar(80),
    ttps_sotien       numeric(15,2)  NOT NULL,
    ttps_trangthai    varchar(20)    NOT NULL DEFAULT 'CHUA_THANH_TOAN',
    ttps_noidung      varchar(30),
    ttps_thoidiemtt   timestamp,
    ttps_ma_giaodich  varchar(50),
    ttps_congtt       varchar(20),
    ttps_taoluc       timestamp      NOT NULL DEFAULT now(),
    ttps_raw          jsonb,
    ttps_han          date,
    ttps_han_qr       timestamp,
    CONSTRAINT thanhtoan_phisan_pkey PRIMARY KEY (ttps_ma),
    CONSTRAINT chk_ttps_ky CHECK ((ttps_ky)::text ~ '^\d{4}-(0[1-9]|1[0-2])$'::text),
    CONSTRAINT chk_ttps_sotien CHECK (ttps_sotien > (0)::numeric),
    CONSTRAINT chk_ttps_trangthai CHECK ((ttps_trangthai)::text = ANY ((ARRAY['CHUA_THANH_TOAN'::character varying, 'DA_THANH_TOAN'::character varying])::text[])),
    CONSTRAINT thanhtoan_phisan_ks_ma_fkey
        FOREIGN KEY (ks_ma)
        REFERENCES khachsan (ks_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT thanhtoan_phisan_nhg_ma_fkey
        FOREIGN KEY (ttps_nhg_ma)
        REFERENCES nganhang (nhg_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT thanhtoan_phisan_stmdtl_ma_fkey
        FOREIGN KEY (stmdtl_ma)
        REFERENCES santhuongmaidientudulich (stmdtl_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------------
-- Bảng 5-70: thongbao_admin_ks
-- Thông báo sàn theo khách sạn (thongbao_admin_ks). Bảng nối thông báo với
-- từng khách sạn nhận và trạng thái đã xem.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS thongbao_admin_ks (
    tbaks_ma           varchar(10)  NOT NULL,
    tba_ma             varchar(10)  NOT NULL,
    ks_ma              varchar(10)  NOT NULL,
    tbaks_daxem        boolean      NOT NULL DEFAULT false,
    tbaks_thoidiemxem  timestamptz,
    CONSTRAINT thongbao_admin_ks_pkey PRIMARY KEY (tbaks_ma),
    CONSTRAINT thongbao_admin_ks_tba_ks_unique UNIQUE (tba_ma, ks_ma),
    CONSTRAINT thongbao_admin_ks_ks_ma_fkey
        FOREIGN KEY (ks_ma)
        REFERENCES khachsan (ks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT thongbao_admin_ks_tba_ma_fkey
        FOREIGN KEY (tba_ma)
        REFERENCES thongbao_admin (tba_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-72: thongbao_ks
-- Thông báo khách sạn (thongbao_ks). Thông báo nội bộ của khách sạn.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS thongbao_ks (
    tbks_ma        varchar(10)  NOT NULL,
    tbks_ten       varchar(50)  NOT NULL,
    tbks_noidung   text,
    tbks_daxem     boolean      DEFAULT false,
    tbks_thoidiem  timestamp,
    tbks_hinhanh   text,
    ks_ma          varchar(10)  NOT NULL,
    CONSTRAINT thongbao_ks_pkey PRIMARY KEY (tbks_ma),
    CONSTRAINT thongbao_ks_ks_ma_fkey
        FOREIGN KEY (ks_ma)
        REFERENCES khachsan (ks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-51: thongtinnhantien_khachsan
-- Thông tin nhận tiền khách sạn (thongtinnhantien_khachsan). Tài khoản ngân
-- hàng nhận tiền của khách sạn, kèm webhook riêng.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS thongtinnhantien_khachsan (
    ks_ma                            varchar(10)   NOT NULL,
    nhg_ma                           varchar(10)   NOT NULL,
    ttnt_ks_sotaikhoan               varchar(19)   NOT NULL,
    ttnt_ks_chutaikhoan              varchar(80),
    ttnt_ks_macdinh                  boolean       NOT NULL DEFAULT false,
    ttnt_ks_webhook_secret           varchar(255),
    ttnt_ks_webhook_secret_saved_at  timestamp,
    CONSTRAINT thongtinnhantien_khachsan_pkey PRIMARY KEY (ks_ma, nhg_ma),
    CONSTRAINT chk_ttnt_ks_stk CHECK ((ttnt_ks_sotaikhoan)::text ~ '^[0-9A-Za-z]{6,19}$'::text),
    CONSTRAINT thongtinnhantien_khachsan_ks_ma_fkey
        FOREIGN KEY (ks_ma)
        REFERENCES khachsan (ks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT thongtinnhantien_khachsan_nhg_ma_fkey
        FOREIGN KEY (nhg_ma)
        REFERENCES nganhang (nhg_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------------
-- Bảng 5-62: chitietkhomgg_khachsan
-- Chi tiết kho mã giảm giá khách sạn (chitietkhomgg_khachsan). Bảng nối lưu
-- mã giảm giá mà từng khách hàng đã nhận/lưu.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS chitietkhomgg_khachsan (
    mgg_ks_ma  varchar(10)  NOT NULL,
    kh_ma      varchar(10)  NOT NULL,
    CONSTRAINT chitietkhomgg_khachsan_pkey PRIMARY KEY (mgg_ks_ma, kh_ma),
    CONSTRAINT chitietkhomgg_khachsan_kh_ma_fkey
        FOREIGN KEY (kh_ma)
        REFERENCES khachhang (kh_ma)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT chitietkhomgg_khachsan_mgg_ks_ma_fkey
        FOREIGN KEY (mgg_ks_ma)
        REFERENCES magiamgiakhachsan (mgg_ks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-25: dichvuks
-- Dịch vụ khách sạn (dichvuks). Dịch vụ khách sạn cung cấp (ăn sáng, spa,
-- đưa đón...) và các chỉ số tương tác.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS dichvuks (
    dvks_ma                           varchar(10)  NOT NULL,
    dvks_ten                          varchar(50)  NOT NULL,
    dvks_mota                         text,
    dvks_khunggiobatdauphucvu         time,
    dvks_khunggiothoiphucvu           time,
    dvks_danhgia                      integer,
    dvks_luotxem                      integer      DEFAULT 0,
    dvks_luotthich                    integer      DEFAULT 0,
    dvks_luotmua                      integer      DEFAULT 0,
    dvks_soluotphucphutoidatrongngay  integer      DEFAULT 1,
    ndv_ma                            varchar(10)  NOT NULL,
    dmdvks_ma                         varchar(10),
    ldvdl_ma                          varchar(10),
    CONSTRAINT dichvuks_pkey PRIMARY KEY (dvks_ma),
    CONSTRAINT chk_dvks_dg CHECK ((dvks_danhgia IS NULL) OR ((dvks_danhgia >= 1) AND (dvks_danhgia <= 5))),
    CONSTRAINT chk_dvks_lm CHECK (dvks_luotmua >= 0),
    CONSTRAINT chk_dvks_lt CHECK (dvks_luotthich >= 0),
    CONSTRAINT chk_dvks_lx CHECK (dvks_luotxem >= 0),
    CONSTRAINT chk_dvks_sl CHECK (dvks_soluotphucphutoidatrongngay >= 0),
    CONSTRAINT dichvuks_dmdvks_ma_fkey
        FOREIGN KEY (dmdvks_ma)
        REFERENCES danhmucdichvuks (dmdvks_ma)
        ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT dichvuks_ldvdl_ma_fkey
        FOREIGN KEY (ldvdl_ma)
        REFERENCES loaidichvuks (ldvks_ma)
        ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT dichvuks_ndv_ma_fkey
        FOREIGN KEY (ndv_ma)
        REFERENCES nganhdichvu (ndv_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------------
-- Bảng 5-34: hoadonkhachsan
-- Hoá đơn khách sạn (hoadonkhachsan). Hoá đơn đặt phòng/dịch vụ của khách
-- tại một khách sạn.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS hoadonkhachsan (
    hdks_ma                  varchar(10)    NOT NULL,
    hdks_thoidiemlaphd       timestamp      NOT NULL DEFAULT now(),
    hdks_ghichu              text,
    hdks_tongtiendichvu      numeric(15,2),
    hdks_phisan              numeric(15,2)  NOT NULL DEFAULT 0,
    hdks_tongtienphuphi      numeric(15,2),
    hdks_tongtiengiamgiasan  numeric(15,2),
    hdks_tongtiengiamgiaks   numeric(15,2),
    hdks_tongtienthanhtoan   numeric(15,2),
    ks_ma                    varchar(10)    NOT NULL,
    pttt_ma                  varchar(10),
    lt_ma                    varchar(10),
    mgg_san_ma               varchar(10),
    mgg_ks_ma                varchar(10),
    kh_ma                    varchar(10)    NOT NULL,
    hdks_tenkhach            varchar(50),
    hdks_sdt                 varchar(14),
    hdks_email               varchar(100),
    hdks_tongtienphong       numeric,
    hdks_trangthai_tt        varchar(20)    NOT NULL DEFAULT 'CHUA_THANH_TOAN',
    hdks_hanthanhtoan        timestamp,
    hdks_ttps_ma             varchar(10),
    hdks_phisan_han          date,
    CONSTRAINT hoadonkhachsan_pkey PRIMARY KEY (hdks_ma),
    CONSTRAINT chk_hdks_phisan CHECK (hdks_phisan >= (0)::numeric),
    CONSTRAINT chk_hdks_trangthai_tt CHECK ((hdks_trangthai_tt)::text = ANY ((ARRAY['CHUA_THANH_TOAN'::character varying, 'DA_THANH_TOAN'::character varying, 'HOAN_TIEN'::character varying])::text[])),
    CONSTRAINT hoadonkhachsan_hdks_ttps_ma_fkey
        FOREIGN KEY (hdks_ttps_ma)
        REFERENCES thanhtoan_phisan (ttps_ma)
        ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT hoadonkhachsan_kh_ma_fkey
        FOREIGN KEY (kh_ma)
        REFERENCES khachhang (kh_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT hoadonkhachsan_ks_ma_fkey
        FOREIGN KEY (ks_ma)
        REFERENCES khachsan (ks_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT hoadonkhachsan_lt_ma_fkey
        FOREIGN KEY (lt_ma)
        REFERENCES lichtrinh (lt_ma)
        ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT hoadonkhachsan_mgg_ks_ma_fkey
        FOREIGN KEY (mgg_ks_ma)
        REFERENCES magiamgiakhachsan (mgg_ks_ma)
        ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT hoadonkhachsan_mgg_san_ma_fkey
        FOREIGN KEY (mgg_san_ma)
        REFERENCES magiamgiasan (mgg_san_ma)
        ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT hoadonkhachsan_pttt_ma_fkey
        FOREIGN KEY (pttt_ma)
        REFERENCES phuongthucthanhtoan (pttt_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------------
-- Bảng 5-66: kiennghi_traodoi
-- Trao đổi kiến nghị (kiennghi_traodoi). Các lượt trao đổi giữa khách sạn
-- và sàn trong một kiến nghị.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS kiennghi_traodoi (
    kntd_ma        varchar(10)  NOT NULL,
    kntd_noidung   text         NOT NULL,
    kntd_thoidiem  timestamptz  NOT NULL DEFAULT now(),
    kntd_nguoigui  varchar(10)  NOT NULL,
    kn_ma          varchar(10)  NOT NULL,
    ks_ma          varchar(10),
    stmdtl_ma      varchar(10),
    CONSTRAINT kiennghi_traodoi_pkey PRIMARY KEY (kntd_ma),
    CONSTRAINT kiennghi_traodoi_nguoi_gui_khop_check CHECK ((((kntd_nguoigui)::text = 'khachsan'::text) AND (ks_ma IS NOT NULL) AND (stmdtl_ma IS NULL)) OR (((kntd_nguoigui)::text = 'admin'::text) AND (ks_ma IS NULL) AND (stmdtl_ma IS NOT NULL))),
    CONSTRAINT kiennghi_traodoi_nguoigui_check CHECK ((kntd_nguoigui)::text = ANY ((ARRAY['khachsan'::character varying, 'admin'::character varying])::text[])),
    CONSTRAINT kiennghi_traodoi_noidung_check CHECK ((char_length(btrim(kntd_noidung)) >= 1) AND (char_length(btrim(kntd_noidung)) <= 5000)),
    CONSTRAINT kiennghi_traodoi_kn_ma_fkey
        FOREIGN KEY (kn_ma)
        REFERENCES kiennghi (kn_ma)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT kiennghi_traodoi_ks_ma_fkey
        FOREIGN KEY (ks_ma)
        REFERENCES khachsan (ks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT kiennghi_traodoi_stmdtl_ma_fkey
        FOREIGN KEY (stmdtl_ma)
        REFERENCES santhuongmaidientudulich (stmdtl_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-10: tang
-- Tầng (tang). Tầng thuộc một khu của khách sạn.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS tang (
    tang_stt  varchar(10)  NOT NULL,
    tang_ten  varchar(50)  NOT NULL,
    khu_ma    varchar(10)  NOT NULL,
    thu_tu    integer      DEFAULT 0,
    CONSTRAINT tang_pkey PRIMARY KEY (tang_stt),
    CONSTRAINT unq_khu_tang_ten UNIQUE (khu_ma, tang_ten),
    CONSTRAINT tang_khu_ma_fkey
        FOREIGN KEY (khu_ma)
        REFERENCES khu (khu_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-37: checkin_hdks
-- Check-in hoá đơn (checkin_hdks). Thông tin nhận phòng và trả phòng của
-- một đơn vị phòng trong hoá đơn.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS checkin_hdks (
    hdks_ma       varchar(10)  NOT NULL,
    pdd_donvi     smallint     NOT NULL,
    cki_luc       timestamp    NOT NULL DEFAULT now(),
    cki_so_khach  integer      NOT NULL DEFAULT 1,
    cki_ghi_chu   text,
    cki_ks_ma     varchar(10),
    cki_capnhat   timestamp    NOT NULL DEFAULT now(),
    cko_luc       timestamp,
    cko_ghi_chu   text,
    cko_ks_ma     varchar(10),
    CONSTRAINT checkin_hdks_pkey PRIMARY KEY (hdks_ma, pdd_donvi),
    CONSTRAINT checkin_hdks_cko_luc_chk CHECK ((cko_luc IS NULL) OR (cko_luc >= cki_luc)),
    CONSTRAINT checkin_hdks_donvi_chk CHECK (pdd_donvi >= 1),
    CONSTRAINT checkin_hdks_so_khach_chk CHECK (cki_so_khach >= 1),
    CONSTRAINT checkin_hdks_cko_ks_ma_fkey
        FOREIGN KEY (cko_ks_ma)
        REFERENCES khachsan (ks_ma)
        ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT checkin_hdks_hdks_ma_fkey
        FOREIGN KEY (hdks_ma)
        REFERENCES hoadonkhachsan (hdks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT checkin_hdks_ks_ma_fkey
        FOREIGN KEY (cki_ks_ma)
        REFERENCES khachsan (ks_ma)
        ON UPDATE CASCADE ON DELETE SET NULL
);

-- ---------------------------------------------------------------------------
-- Bảng 5-33: chitiethd_dvks
-- Chi tiết hoá đơn dịch vụ (chitiethd_dvks). Dòng dịch vụ trong hoá đơn
-- khách sạn: số lượng, đơn giá, thành tiền.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS chitiethd_dvks (
    cthd_dvks_soluong    integer,
    cthd_dvks_thanhtien  numeric(15,2),
    cthd_dvks_mota       text,
    hdks_ma              varchar(10)    NOT NULL,
    dvks_ma              varchar(10)    NOT NULL,
    cthd_dvks_ngay       date           NOT NULL,
    cthd_dvks_dongia     numeric,
    cthd_dvks_giathue    numeric,
    CONSTRAINT chitiethd_dvks_pkey PRIMARY KEY (hdks_ma, dvks_ma, cthd_dvks_ngay),
    CONSTRAINT chitiethd_dvks_cthd_dvks_soluong_check CHECK (cthd_dvks_soluong > 0),
    CONSTRAINT chitiethd_dvks_dvks_ma_fkey
        FOREIGN KEY (dvks_ma)
        REFERENCES dichvuks (dvks_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chitiethd_dvks_hdks_ma_fkey
        FOREIGN KEY (hdks_ma)
        REFERENCES hoadonkhachsan (hdks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-36: chitiettrangthai_hdks
-- Chi tiết trạng thái hoá đơn (chitiettrangthai_hdks). Lịch sử chuyển trạng
-- thái của hoá đơn khách sạn.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS chitiettrangthai_hdks (
    cttt_hdks_thoidiem  timestamp    NOT NULL,
    cttt_hdks_ghichu    text,
    hdks_ma             varchar(10)  NOT NULL,
    ttd_ma              varchar(10)  NOT NULL,
    CONSTRAINT chitiettrangthai_hdks_pkey PRIMARY KEY (cttt_hdks_thoidiem, hdks_ma, ttd_ma),
    CONSTRAINT chitiettrangthai_hdks_hdks_ma_fkey
        FOREIGN KEY (hdks_ma)
        REFERENCES hoadonkhachsan (hdks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT chitiettrangthai_hdks_ttd_ma_fkey
        FOREIGN KEY (ttd_ma)
        REFERENCES trangthaidon (ttd_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------------
-- Bảng 5-56: danhgiadichvuks
-- Đánh giá dịch vụ khách sạn (danhgiadichvuks). Đánh giá của khách về dịch
-- vụ khách sạn đã dùng.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS danhgiadichvuks (
    dgdv_ks_thoidiem          timestamp    NOT NULL,
    dgdv_ks_sao               integer,
    dgdv_ks_noidung           text,
    dgdv_ks_phanhoi           text,
    hdks_ma                   varchar(10)  NOT NULL,
    dvks_ma                   varchar(10)  NOT NULL,
    dgdv_ks_phanhoi_thoidiem  timestamp,
    CONSTRAINT danhgiadichvuks_pkey PRIMARY KEY (dgdv_ks_thoidiem, hdks_ma, dvks_ma),
    CONSTRAINT danhgiadichvuks_dgdv_ks_sao_check CHECK ((dgdv_ks_sao >= 1) AND (dgdv_ks_sao <= 5)),
    CONSTRAINT danhgiadichvuks_phanhoi_time_chk CHECK ((dgdv_ks_phanhoi_thoidiem IS NULL) OR (dgdv_ks_phanhoi IS NOT NULL)),
    CONSTRAINT danhgiadichvuks_dvks_ma_fkey
        FOREIGN KEY (dvks_ma)
        REFERENCES dichvuks (dvks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT danhgiadichvuks_hdks_ma_fkey
        FOREIGN KEY (hdks_ma)
        REFERENCES hoadonkhachsan (hdks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-54: danhgiakhachsan
-- Đánh giá khách sạn (danhgiakhachsan). Đánh giá của khách về vệ sinh và
-- phục vụ của khách sạn.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS danhgiakhachsan (
    hdks_ma                varchar(10)  NOT NULL,
    dgks_loai              varchar(10)  NOT NULL,
    dgks_thoidiem          timestamp    NOT NULL DEFAULT now(),
    dgks_sao               smallint     NOT NULL,
    dgks_noidung           text,
    dgks_phanhoi           text,
    dgks_phanhoi_thoidiem  timestamp,
    CONSTRAINT danhgiakhachsan_pkey PRIMARY KEY (hdks_ma, dgks_loai),
    CONSTRAINT danhgiakhachsan_loai_chk CHECK ((dgks_loai)::text = ANY ((ARRAY['VESINH'::character varying, 'PHUCVU'::character varying])::text[])),
    CONSTRAINT danhgiakhachsan_phanhoi_time_chk CHECK ((dgks_phanhoi_thoidiem IS NULL) OR (dgks_phanhoi IS NOT NULL)),
    CONSTRAINT danhgiakhachsan_sao_chk CHECK ((dgks_sao >= 1) AND (dgks_sao <= 5)),
    CONSTRAINT danhgiakhachsan_hdks_fkey
        FOREIGN KEY (hdks_ma)
        REFERENCES hoadonkhachsan (hdks_ma)
        ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-29: dichvuks_hinhanh
-- Hình ảnh dịch vụ khách sạn (dichvuks_hinhanh). Thư viện ảnh của dịch vụ
-- khách sạn.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS dichvuks_hinhanh (
    dvksha_ma        varchar(10)  NOT NULL,
    dvksha_link      text,
    dvksha_anhchinh  boolean,
    dvksha_mota      text,
    dvksha_sothutu   integer,
    dvks_ma          varchar(10)  NOT NULL,
    CONSTRAINT dichvuks_hinhanh_pkey PRIMARY KEY (dvksha_ma),
    CONSTRAINT dichvuks_hinhanh_dvks_ma_fkey
        FOREIGN KEY (dvks_ma)
        REFERENCES dichvuks (dvks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-30: dichvuks_khu
-- Dịch vụ theo khu (dichvuks_khu). Bảng nối cho biết dịch vụ nào được phục
-- vụ tại khu nào.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS dichvuks_khu (
    dvks_ma  varchar(10)  NOT NULL,
    khu_ma   varchar(10)  NOT NULL,
    CONSTRAINT dichvuks_khu_pkey PRIMARY KEY (dvks_ma, khu_ma),
    CONSTRAINT dichvuks_khu_dvks_ma_fkey
        FOREIGN KEY (dvks_ma)
        REFERENCES dichvuks (dvks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT dichvuks_khu_khu_ma_fkey
        FOREIGN KEY (khu_ma)
        REFERENCES khu (khu_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-31: dichvutonngay
-- Dịch vụ tồn theo ngày (dichvutonngay). Số lượt phục vụ còn lại của dịch
-- vụ trong ngày.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS dichvutonngay (
    dvks_ma       varchar(10)  NOT NULL,
    dvtn_ngay     date         NOT NULL,
    dvtn_conlai   integer      NOT NULL,
    dvtn_capnhat  timestamp    NOT NULL DEFAULT now(),
    CONSTRAINT dichvutonngay_pkey PRIMARY KEY (dvks_ma, dvtn_ngay),
    CONSTRAINT dichvutonngay_dvtn_conlai_check CHECK (dvtn_conlai >= 0),
    CONSTRAINT dichvutonngay_dvks_ma_fkey
        FOREIGN KEY (dvks_ma)
        REFERENCES dichvuks (dvks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-28: gia_dich_vu
-- Giá dịch vụ (gia_dich_vu). Giá bán của dịch vụ theo từng thời điểm.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS gia_dich_vu (
    gdv_ma        varchar(10)    NOT NULL,
    gdv_thoidiem  timestamp,
    gdv_gia       numeric(15,2),
    dvks_ma       varchar(10)    NOT NULL,
    CONSTRAINT gia_dich_vu_pkey PRIMARY KEY (gdv_ma),
    CONSTRAINT chk_gdv_gia CHECK ((gdv_gia IS NULL) OR (gdv_gia >= (0)::numeric)),
    CONSTRAINT gia_dich_vu_dvks_ma_fkey
        FOREIGN KEY (dvks_ma)
        REFERENCES dichvuks (dvks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-64: kiennghi_hinhanh
-- Hình ảnh kiến nghị (kiennghi_hinhanh). Ảnh đính kèm trong nội dung trao
-- đổi kiến nghị.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS kiennghi_hinhanh (
    knh_ma       varchar(10)  NOT NULL,
    knh_link     text         NOT NULL,
    knh_mota     text,
    knh_sothutu  integer,
    kntd_ma      varchar(10)  NOT NULL,
    CONSTRAINT kiennghi_hinhanh_pkey PRIMARY KEY (knh_ma),
    CONSTRAINT kiennghi_hinhanh_kntd_ma_fkey
        FOREIGN KEY (kntd_ma)
        REFERENCES kiennghi_traodoi (kntd_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-65: kiennghi_tepdinhkem
-- Tệp đính kèm kiến nghị (kiennghi_tepdinhkem). Tệp đính kèm trong nội dung
-- trao đổi kiến nghị.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS kiennghi_tepdinhkem (
    knt_ma         varchar(10)   NOT NULL,
    knt_ten        text          NOT NULL,
    knt_link       text          NOT NULL,
    knt_mime       varchar(100),
    knt_kichthuoc  integer,
    knt_thoidiem   timestamptz   NOT NULL DEFAULT now(),
    kntd_ma        varchar(10)   NOT NULL,
    CONSTRAINT kiennghi_tepdinhkem_pkey PRIMARY KEY (knt_ma),
    CONSTRAINT kiennghi_tepdinhkem_kntd_ma_fkey
        FOREIGN KEY (kntd_ma)
        REFERENCES kiennghi_traodoi (kntd_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-11: phong
-- Phòng (phong). Phòng/villa/căn hộ cho thuê của khách sạn, gồm cả phòng
-- đại diện theo nhóm.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS phong (
    phong_ma         varchar(10)   NOT NULL,
    phong_ten        varchar(50)   NOT NULL,
    phong_succhua    integer,
    phong_luotthich  integer       DEFAULT 0,
    phong_danhgia    integer,
    phong_luotxem    integer       DEFAULT 0,
    phong_luotmua    integer       DEFAULT 0,
    tang_stt         varchar(10),
    dmp_ma           varchar(10),
    lp_ma            varchar(10),
    ndv_ma           varchar(10)   NOT NULL,
    is_dai_dien      boolean       DEFAULT false,
    nhom_phong_ma    varchar(50),
    phong_so         varchar(50),
    phong_dientich   numeric(5,1),
    CONSTRAINT phong_pkey PRIMARY KEY (phong_ma),
    CONSTRAINT chk_phong_dg CHECK ((phong_danhgia IS NULL) OR ((phong_danhgia >= 1) AND (phong_danhgia <= 5))),
    CONSTRAINT chk_phong_dientich CHECK ((phong_dientich IS NULL) OR ((phong_dientich >= (1)::numeric) AND (phong_dientich <= 9999.9))),
    CONSTRAINT chk_phong_lm CHECK (phong_luotmua >= 0),
    CONSTRAINT chk_phong_lt CHECK (phong_luotthich >= 0),
    CONSTRAINT chk_phong_lx CHECK (phong_luotxem >= 0),
    CONSTRAINT chk_phong_sc CHECK ((phong_succhua IS NULL) OR (phong_succhua >= 0)),
    CONSTRAINT chk_phong_so_bat_buoc CHECK ((phong_so IS NOT NULL) OR (is_dai_dien IS TRUE)),
    CONSTRAINT chk_phong_so_dai_dien CHECK ((is_dai_dien IS NOT TRUE) OR (phong_so IS NULL)),
    CONSTRAINT phong_dmp_ma_fkey
        FOREIGN KEY (dmp_ma)
        REFERENCES danhmucphong (dmp_ma)
        ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT phong_lp_ma_fkey
        FOREIGN KEY (lp_ma)
        REFERENCES loaiphong (lp_ma)
        ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT phong_ndv_ma_fkey
        FOREIGN KEY (ndv_ma)
        REFERENCES nganhdichvu (ndv_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT phong_tang_stt_fkey
        FOREIGN KEY (tang_stt)
        REFERENCES tang (tang_stt)
        ON UPDATE CASCADE ON DELETE SET NULL
);

-- ---------------------------------------------------------------------------
-- Bảng 5-45: phuphi_hdks
-- Phụ phí hoá đơn (phuphi_hdks). Các khoản phụ phí cộng thêm vào hoá đơn
-- khách sạn.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS phuphi_hdks (
    pphdks_ma        varchar(10)    NOT NULL,
    pphdks_ten       varchar(50)    NOT NULL,
    pphdks_mota      text,
    pphdks_thoigian  numeric(10,2),
    hdks_ma          varchar(10)    NOT NULL,
    CONSTRAINT phuphi_hdks_pkey PRIMARY KEY (pphdks_ma),
    CONSTRAINT phuphi_hdks_hdks_ma_fkey
        FOREIGN KEY (hdks_ma)
        REFERENCES hoadonkhachsan (hdks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-43: thanhtoan_hdks
-- Thanh toán hoá đơn khách sạn (thanhtoan_hdks). Giao dịch thanh toán của
-- khách cho hoá đơn khách sạn.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS thanhtoan_hdks (
    tt_ma           varchar(10)    NOT NULL,
    hdks_ma         varchar(10)    NOT NULL,
    ks_ma           varchar(10)    NOT NULL,
    tt_nhg_ma       varchar(10)    NOT NULL,
    tt_sotaikhoan   varchar(19)    NOT NULL,
    tt_pttt_ma      varchar(10)    NOT NULL,
    tt_sotien       numeric(15,2)  NOT NULL,
    tt_noidung      varchar(30)    NOT NULL,
    tt_trangthai    varchar(20)    NOT NULL DEFAULT 'CHO_THANH_TOAN',
    tt_hethanluc    timestamp      NOT NULL,
    tt_thoidiemtt   timestamp,
    tt_ma_giaodich  varchar(50),
    tt_congtt       varchar(20),
    tt_taoluc       timestamp      NOT NULL DEFAULT now(),
    tt_raw          jsonb,
    CONSTRAINT thanhtoan_hdks_pkey PRIMARY KEY (tt_ma),
    CONSTRAINT thanhtoan_hdks_tt_sotien_check CHECK (tt_sotien > (0)::numeric),
    CONSTRAINT thanhtoan_hdks_tt_trangthai_check CHECK ((tt_trangthai)::text = ANY ((ARRAY['CHO_THANH_TOAN'::character varying, 'DA_THANH_TOAN'::character varying, 'HET_HAN'::character varying, 'HUY'::character varying, 'THIEU_TIEN'::character varying])::text[])),
    CONSTRAINT thanhtoan_hdks_hdks_ma_fkey
        FOREIGN KEY (hdks_ma)
        REFERENCES hoadonkhachsan (hdks_ma)
        ON DELETE CASCADE,
    CONSTRAINT thanhtoan_hdks_ks_ma_tt_nhg_ma_fkey
        FOREIGN KEY (ks_ma, tt_nhg_ma)
        REFERENCES thongtinnhantien_khachsan (ks_ma, nhg_ma),
    CONSTRAINT thanhtoan_hdks_tt_ma_ltt_fkey
        FOREIGN KEY (tt_ma)
        REFERENCES lan_thanh_toan (ltt_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT thanhtoan_hdks_tt_pttt_ma_fkey
        FOREIGN KEY (tt_pttt_ma)
        REFERENCES phuongthucthanhtoan (pttt_ma)
);

-- ---------------------------------------------------------------------------
-- Bảng 5-49: yeucauxulysuco_ks
-- Yêu cầu xử lý sự cố khách sạn (yeucauxulysuco_ks). Yêu cầu xử lý sự cố
-- phát sinh từ hoá đơn khách sạn.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS yeucauxulysuco_ks (
    ycxlsc_ks_ma             varchar(10)  NOT NULL,
    ycxlsc_ks_ten            varchar(50)  NOT NULL,
    ycxlsc_ks_mota           text,
    ycxlsc_ks_thoidiemlap    timestamp,
    ycxlsc_ks_thoidiemxuly   timestamp,
    ycxlsc_ks_trangthaixuly  boolean,
    hdks_ma                  varchar(10)  NOT NULL,
    CONSTRAINT yeucauxulysuco_ks_pkey PRIMARY KEY (ycxlsc_ks_ma),
    CONSTRAINT yeucauxulysuco_ks_hdks_ma_fkey
        FOREIGN KEY (hdks_ma)
        REFERENCES hoadonkhachsan (hdks_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------------
-- Bảng 5-32: checkin_dvks
-- Check-in dịch vụ (checkin_dvks). Ghi nhận khách sử dụng (check-in) một
-- đơn vị dịch vụ trong hoá đơn.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS checkin_dvks (
    hdks_ma      varchar(10)  NOT NULL,
    dvks_ma      varchar(10)  NOT NULL,
    cdv_ngay     date         NOT NULL,
    cdv_donvi    smallint     NOT NULL,
    cdv_luc      timestamp    NOT NULL DEFAULT now(),
    cdv_ghi_chu  text,
    cdv_ks_ma    varchar(10),
    cdv_capnhat  timestamp    NOT NULL DEFAULT now(),
    CONSTRAINT checkin_dvks_pkey PRIMARY KEY (hdks_ma, dvks_ma, cdv_ngay, cdv_donvi),
    CONSTRAINT checkin_dvks_donvi_chk CHECK (cdv_donvi >= 1),
    CONSTRAINT checkin_dvks_dong_fkey
        FOREIGN KEY (hdks_ma, dvks_ma, cdv_ngay)
        REFERENCES chitiethd_dvks (hdks_ma, dvks_ma, cthd_dvks_ngay)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT checkin_dvks_ks_ma_fkey
        FOREIGN KEY (cdv_ks_ma)
        REFERENCES khachsan (ks_ma)
        ON UPDATE CASCADE ON DELETE SET NULL
);

-- ---------------------------------------------------------------------------
-- Bảng 5-38: checkin_khach
-- Check-in khách (checkin_khach). Danh sách khách lưu trú khai báo khi nhận
-- phòng.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS checkin_khach (
    hdks_ma         varchar(10)   NOT NULL,
    pdd_donvi       smallint      NOT NULL,
    ckk_stt         smallint      NOT NULL,
    ckk_hoten       varchar(50)   NOT NULL,
    ckk_loaigiayto  varchar(10)   NOT NULL DEFAULT 'CCCD',
    ckk_sogiayto    varchar(20)   NOT NULL,
    ckk_ngaysinh    date          NOT NULL,
    ckk_gioitinh    varchar(10)   NOT NULL,
    ckk_quoctich    varchar(50)   NOT NULL DEFAULT 'Việt Nam',
    ckk_quequan     varchar(200)  NOT NULL,
    ckk_thuongtru   varchar(200)  NOT NULL,
    ckk_capnhat     timestamptz   NOT NULL DEFAULT now(),
    CONSTRAINT checkin_khach_pkey PRIMARY KEY (hdks_ma, pdd_donvi, ckk_stt),
    CONSTRAINT checkin_khach_sogiayto_uk UNIQUE (hdks_ma, pdd_donvi, ckk_sogiayto),
    CONSTRAINT checkin_khach_gioitinh_chk CHECK ((ckk_gioitinh)::text = ANY ((ARRAY['NAM'::character varying, 'NU'::character varying, 'KHAC'::character varying])::text[])),
    CONSTRAINT checkin_khach_loaigiayto_chk CHECK ((ckk_loaigiayto)::text = ANY ((ARRAY['CCCD'::character varying, 'HOCHIEU'::character varying, 'KHAC'::character varying])::text[])),
    CONSTRAINT checkin_khach_stt_chk CHECK (ckk_stt >= 1),
    CONSTRAINT checkin_khach_suat_fkey
        FOREIGN KEY (hdks_ma, pdd_donvi)
        REFERENCES checkin_hdks (hdks_ma, pdd_donvi)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-41: chi_tiet_tt_duyet_phong
-- Chi tiết trạng thái duyệt phòng (chi_tiet_tt_duyet_phong). Lịch sử gửi
-- duyệt, phản hồi giữa khách sạn và sàn cho từng phòng.
-- ---------------------------------------------------------------------------

CREATE SEQUENCE IF NOT EXISTS chi_tiet_tt_duyet_phong_id_seq;

CREATE TABLE IF NOT EXISTS chi_tiet_tt_duyet_phong (
    phong_ma      varchar(10)  NOT NULL,
    ttdp_ma       varchar(10)  NOT NULL,
    id            integer      NOT NULL DEFAULT nextval('chi_tiet_tt_duyet_phong_id_seq'),
    thoigian      timestamp    DEFAULT CURRENT_TIMESTAMP,
    yeu_cau_ks    text,
    phan_hoi_san  text,
    CONSTRAINT chi_tiet_tt_duyet_phong_pkey PRIMARY KEY (id),
    CONSTRAINT chi_tiet_tt_duyet_phong_phong_ma_fkey
        FOREIGN KEY (phong_ma)
        REFERENCES phong (phong_ma)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT chi_tiet_tt_duyet_phong_ttdp_ma_fkey
        FOREIGN KEY (ttdp_ma)
        REFERENCES trang_thai_duyet_phong (ttdp_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

ALTER SEQUENCE chi_tiet_tt_duyet_phong_id_seq OWNED BY chi_tiet_tt_duyet_phong.id;

-- ---------------------------------------------------------------------------
-- Bảng 5-22: chi_tiet_tt_phong
-- Chi tiết trạng thái phòng (chi_tiet_tt_phong). Khoảng thời gian áp dụng
-- một trạng thái cho phòng theo khung giờ.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS chi_tiet_tt_phong (
    ttp_thoidiembd  date         NOT NULL,
    ttp_thoidiemkt  date         NOT NULL,
    phong_ma        varchar(10)  NOT NULL,
    ttp_ma          varchar(10)  NOT NULL,
    kg_ma           varchar(10)  NOT NULL,
    CONSTRAINT chi_tiet_tt_phong_pkey PRIMARY KEY (ttp_thoidiembd, ttp_thoidiemkt, phong_ma, ttp_ma, kg_ma),
    CONSTRAINT chk_cttt_phong_tg CHECK (ttp_thoidiemkt >= ttp_thoidiembd),
    CONSTRAINT chi_tiet_tt_phong_kg_ma_fkey
        FOREIGN KEY (kg_ma)
        REFERENCES phong_khung_gio (kg_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chi_tiet_tt_phong_phong_ma_fkey
        FOREIGN KEY (phong_ma)
        REFERENCES phong (phong_ma)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT chi_tiet_tt_phong_ttp_ma_fkey
        FOREIGN KEY (ttp_ma)
        REFERENCES trang_thai_phong (ttp_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------------
-- Bảng 5-35: chitiethd_phong
-- Chi tiết hoá đơn phòng (chitiethd_phong). Dòng phòng trong hoá đơn theo
-- ngày và khung giờ.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS chitiethd_phong (
    phong_thanhtien     numeric(15,2),
    phong_ghichu        text,
    hdks_ma             varchar(10)    NOT NULL,
    phong_ma            varchar(10)    NOT NULL,
    kg_ma               varchar(10)    NOT NULL,
    cthd_phong_ngay     date           NOT NULL,
    cthd_phong_soluong  integer        NOT NULL DEFAULT 1,
    cthd_phong_dongia   numeric,
    cthd_phong_giathue  numeric,
    CONSTRAINT chitiethd_phong_pkey PRIMARY KEY (hdks_ma, phong_ma, kg_ma, cthd_phong_ngay),
    CONSTRAINT chk_cthd_phong_soluong CHECK (cthd_phong_soluong > 0),
    CONSTRAINT chitiethd_phong_hdks_ma_fkey
        FOREIGN KEY (hdks_ma)
        REFERENCES hoadonkhachsan (hdks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT chitiethd_phong_kg_ma_fkey
        FOREIGN KEY (kg_ma)
        REFERENCES phong_khung_gio (kg_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chitiethd_phong_phong_ma_fkey
        FOREIGN KEY (phong_ma)
        REFERENCES phong (phong_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------------
-- Bảng 5-55: danhgiaphong
-- Đánh giá phòng (danhgiaphong). Đánh giá của khách về từng phòng sau khi
-- trả phòng.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS danhgiaphong (
    dgp_thoidiem          timestamp    NOT NULL,
    dgp_sao               integer,
    dgp_noidung           text,
    dgp_phanhoi           text,
    hdks_ma               varchar(10)  NOT NULL,
    phong_ma              varchar(10)  NOT NULL,
    dgp_phanhoi_thoidiem  timestamp,
    CONSTRAINT danhgiaphong_pkey PRIMARY KEY (hdks_ma, phong_ma, dgp_thoidiem),
    CONSTRAINT danhgiaphong_dgp_sao_check CHECK ((dgp_sao >= 1) AND (dgp_sao <= 5)),
    CONSTRAINT danhgiaphong_phanhoi_time_chk CHECK ((dgp_phanhoi_thoidiem IS NULL) OR (dgp_phanhoi IS NOT NULL)),
    CONSTRAINT danhgiaphong_hdks_ma_fkey
        FOREIGN KEY (hdks_ma)
        REFERENCES hoadonkhachsan (hdks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT danhgiaphong_phong_ma_fkey
        FOREIGN KEY (phong_ma)
        REFERENCES phong (phong_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-14: gia_phong
-- Giá phòng (gia_phong). Giá thuê phòng theo khung giờ và theo đợt (ngày
-- thường, lễ, cuối tuần).
-- ---------------------------------------------------------------------------

CREATE SEQUENCE IF NOT EXISTS gia_phong_gp_id_seq;

CREATE TABLE IF NOT EXISTS gia_phong (
    gp_thoidiem     date           NOT NULL,
    gp_giathue      numeric(15,2),
    phong_ma        varchar(10)    NOT NULL,
    kg_ma           varchar(10)    NOT NULL,
    gp_id           integer        NOT NULL DEFAULT nextval('gia_phong_gp_id_seq'),
    gp_ten_dot      varchar(100),
    gp_ngaybatdau   date,
    gp_ngayketthuc  date,
    so_luong        integer        DEFAULT 1,
    CONSTRAINT gia_phong_pkey PRIMARY KEY (gp_id),
    CONSTRAINT chk_gia_phong CHECK ((gp_giathue IS NULL) OR (gp_giathue >= (0)::numeric)),
    CONSTRAINT gia_phong_kg_ma_fkey
        FOREIGN KEY (kg_ma)
        REFERENCES phong_khung_gio (kg_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT gia_phong_phong_ma_fkey
        FOREIGN KEY (phong_ma)
        REFERENCES phong (phong_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

ALTER SEQUENCE gia_phong_gp_id_seq OWNED BY gia_phong.gp_id;

-- ---------------------------------------------------------------------------
-- Bảng 5-59: hinhanhdanhgiadichvuks
-- Hình ảnh đánh giá dịch vụ (hinhanhdanhgiadichvuks). Ảnh khách đính kèm
-- khi đánh giá dịch vụ khách sạn.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS hinhanhdanhgiadichvuks (
    hinhdgdv_ma       varchar(10)  NOT NULL,
    hdks_ma           varchar(10)  NOT NULL,
    dvks_ma           varchar(10)  NOT NULL,
    dgdv_ks_thoidiem  timestamp    NOT NULL,
    hinhdgdv_link     text         NOT NULL,
    hinhdgdv_mota     text,
    hinhdgdv_sothutu  integer      NOT NULL DEFAULT 0,
    CONSTRAINT hinhanhdanhgiadichvuks_pkey PRIMARY KEY (hinhdgdv_ma),
    CONSTRAINT hinhanhdanhgiadichvuks_danhgia_fkey
        FOREIGN KEY (hdks_ma, dvks_ma, dgdv_ks_thoidiem)
        REFERENCES danhgiadichvuks (hdks_ma, dvks_ma, dgdv_ks_thoidiem)
        ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-57: hinhanhdanhgiakhachsan
-- Hình ảnh đánh giá khách sạn (hinhanhdanhgiakhachsan). Ảnh khách đính kèm
-- khi đánh giá khách sạn.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS hinhanhdanhgiakhachsan (
    hinhdgks_ma       varchar(10)  NOT NULL,
    hdks_ma           varchar(10)  NOT NULL,
    dgks_loai         varchar(10)  NOT NULL,
    hinhdgks_link     text         NOT NULL,
    hinhdgks_mota     text,
    hinhdgks_sothutu  integer      NOT NULL DEFAULT 0,
    CONSTRAINT hinhanhdanhgiakhachsan_pkey PRIMARY KEY (hinhdgks_ma),
    CONSTRAINT hinhanhdanhgiakhachsan_danhgia_fkey
        FOREIGN KEY (hdks_ma, dgks_loai)
        REFERENCES danhgiakhachsan (hdks_ma, dgks_loai)
        ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-17: hinhanhphong
-- Hình ảnh phòng (hinhanhphong). Thư viện ảnh của từng phòng.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS hinhanhphong (
    haphong_ma        varchar(10)  NOT NULL,
    haphong_link      text,
    haphong_anhchinh  boolean,
    haphong_mota      text,
    phong_ma          varchar(10)  NOT NULL,
    haphong_sothutu   integer      NOT NULL DEFAULT 0,
    CONSTRAINT hinhanhphong_pkey PRIMARY KEY (haphong_ma),
    CONSTRAINT hinhanhphong_phong_ma_fkey
        FOREIGN KEY (phong_ma)
        REFERENCES phong (phong_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-47: hoantien_ks
-- Hoàn tiền khách sạn (hoantien_ks). Yêu cầu và kết quả hoàn tiền cho khách
-- của khách sạn.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS hoantien_ks (
    htks_ma                 varchar(10)    NOT NULL,
    htks_ten                varchar(50)    NOT NULL,
    htks_mota               text,
    htks_hinhanh            text,
    htks_thoidiemlap        timestamp,
    htks_thoidiemhoantien   timestamp,
    htks_sotienhoan         numeric(15,2),
    htks_trangthaihoantien  boolean,
    ycxlsc_ks_ma            varchar(10)    NOT NULL,
    CONSTRAINT hoantien_ks_pkey PRIMARY KEY (htks_ma),
    CONSTRAINT hoantien_ks_ycxlsc_ks_ma_fkey
        FOREIGN KEY (ycxlsc_ks_ma)
        REFERENCES yeucauxulysuco_ks (ycxlsc_ks_ma)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------------
-- Bảng 5-48: minhchungsuco_ks
-- Minh chứng sự cố khách sạn (minhchungsuco_ks). Hình ảnh, mô tả làm minh
-- chứng cho yêu cầu xử lý sự cố.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS minhchungsuco_ks (
    mcsc_ks_ma        varchar(10)  NOT NULL,
    mcsc_ks_ten       varchar(50)  NOT NULL,
    mcsc_ks_hinhanh   text,
    mcsc_ks_mota      text,
    mcsc_ks_thoidiem  timestamp,
    ycxlsc_ks_ma      varchar(10)  NOT NULL,
    CONSTRAINT minhchungsuco_ks_pkey PRIMARY KEY (mcsc_ks_ma),
    CONSTRAINT minhchungsuco_ks_ycxlsc_ks_ma_fkey
        FOREIGN KEY (ycxlsc_ks_ma)
        REFERENCES yeucauxulysuco_ks (ycxlsc_ks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-23: phong_da_dat
-- Phòng đã đặt (phong_da_dat). Số đơn vị phòng đã bán theo ngày, dùng để
-- tính tồn phòng.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS phong_da_dat (
    phong_ma     varchar(10)  NOT NULL,
    kg_ma        varchar(10)  NOT NULL,
    pdd_ngay     date         NOT NULL,
    hdks_ma      varchar(10)  NOT NULL,
    pdd_donvi    smallint     NOT NULL,
    pdd_capnhat  timestamp    NOT NULL DEFAULT now(),
    CONSTRAINT phong_da_dat_pkey PRIMARY KEY (phong_ma, kg_ma, pdd_ngay),
    CONSTRAINT phong_da_dat_donvi_uq UNIQUE (hdks_ma, pdd_donvi, kg_ma, pdd_ngay),
    CONSTRAINT phong_da_dat_donvi_chk CHECK (pdd_donvi >= 1),
    CONSTRAINT phong_da_dat_hdks_ma_fkey
        FOREIGN KEY (hdks_ma)
        REFERENCES hoadonkhachsan (hdks_ma)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT phong_da_dat_kg_ma_fkey
        FOREIGN KEY (kg_ma)
        REFERENCES phong_khung_gio (kg_ma)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT phong_da_dat_phong_ma_fkey
        FOREIGN KEY (phong_ma)
        REFERENCES phong (phong_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-24: phong_ton_ngay
-- Tồn phòng theo ngày (phong_ton_ngay). Số phòng đã bán trong ngày theo
-- từng khung giờ (chống bán quá số lượng).
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS phong_ton_ngay (
    phong_ma     varchar(10)  NOT NULL,
    kg_ma        varchar(10)  NOT NULL,
    ptn_ngay     date         NOT NULL,
    ptn_daban    integer      NOT NULL DEFAULT 0,
    ptn_capnhat  timestamp    NOT NULL DEFAULT now(),
    CONSTRAINT phong_ton_ngay_pkey PRIMARY KEY (phong_ma, kg_ma, ptn_ngay),
    CONSTRAINT phong_ton_ngay_ptn_daban_check CHECK (ptn_daban >= 0),
    CONSTRAINT phong_ton_ngay_kg_ma_fkey
        FOREIGN KEY (kg_ma)
        REFERENCES phong_khung_gio (kg_ma)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT phong_ton_ngay_phong_ma_fkey
        FOREIGN KEY (phong_ma)
        REFERENCES phong (phong_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-19: tiennghi_phong
-- Tiện nghi phòng (tiennghi_phong). Tiện nghi gắn với từng phòng, kèm ảnh
-- minh hoạ.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS tiennghi_phong (
    tn_ma         varchar(10)  NOT NULL,
    phong_ma      varchar(10)  NOT NULL,
    pha_ma        varchar(10)  NOT NULL,
    pha_link      text,
    pha_anhchinh  boolean,
    pha_mota      text,
    pha_sothutu   integer,
    tn_sothutu    integer      DEFAULT 0,
    CONSTRAINT tiennghi_phong_pkey PRIMARY KEY (tn_ma, phong_ma, pha_ma),
    CONSTRAINT tiennghi_phong_phong_ma_fkey
        FOREIGN KEY (phong_ma)
        REFERENCES phong (phong_ma)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT tiennghi_phong_tn_ma_fkey
        FOREIGN KEY (tn_ma)
        REFERENCES tien_nghi (tn_ma)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Bảng 5-58: hinhanhdanhgiaphong
-- Hình ảnh đánh giá phòng (hinhanhdanhgiaphong). Ảnh khách đính kèm khi
-- đánh giá phòng.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS hinhanhdanhgiaphong (
    hinhdgp_ma       varchar(10)  NOT NULL,
    hdks_ma          varchar(10)  NOT NULL,
    phong_ma         varchar(10)  NOT NULL,
    dgp_thoidiem     timestamp    NOT NULL,
    hinhdgp_link     text         NOT NULL,
    hinhdgp_mota     text,
    hinhdgp_sothutu  integer      NOT NULL DEFAULT 0,
    CONSTRAINT hinhanhdanhgiaphong_pkey PRIMARY KEY (hinhdgp_ma),
    CONSTRAINT hinhanhdanhgiaphong_danhgia_fkey
        FOREIGN KEY (hdks_ma, phong_ma, dgp_thoidiem)
        REFERENCES danhgiaphong (hdks_ma, phong_ma, dgp_thoidiem)
        ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- HÀM VÀ TRIGGER: kiểm tra trùng tên phòng trong cùng khách sạn
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION check_duplicate_room_name()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
DECLARE
    v_ks_ma VARCHAR(10);
    v_count INTEGER;
BEGIN
    -- Lấy mã khách sạn (ks_ma) từ Tầng và Khu
    SELECT k.ks_ma INTO v_ks_ma
    FROM tang t
    JOIN khu k ON t.khu_ma = k.khu_ma
    WHERE t.tang_stt = NEW.tang_stt;

    -- Đếm xem đã có phòng nào trùng tên trong khách sạn này chưa (trừ chính nó ra nếu đang Update)
    SELECT COUNT(*) INTO v_count
    FROM phong p
    JOIN tang t ON p.tang_stt = t.tang_stt
    JOIN khu k ON t.khu_ma = k.khu_ma
    WHERE k.ks_ma = v_ks_ma 
      AND LOWER(p.phong_ten) = LOWER(NEW.phong_ten) -- Không phân biệt hoa thường
      AND p.phong_ma != NEW.phong_ma;

    -- Nếu có trùng thì chặn lại và báo lỗi
    IF v_count > 0 THEN
        RAISE EXCEPTION 'Tên phòng "%" đã tồn tại trong khách sạn này. Vui lòng chọn tên khác.', NEW.phong_ten;
    END IF;

    RETURN NEW;
END;
$function$

CREATE TRIGGER trg_check_duplicate_room_name BEFORE INSERT OR UPDATE ON phong FOR EACH ROW EXECUTE FUNCTION check_duplicate_room_name();

-- ---------------------------------------------------------------------------
-- CHỈ MỤC (index)
-- ---------------------------------------------------------------------------
-- checkin_dvks
CREATE INDEX idx_checkin_dvks_ks_ma ON checkin_dvks USING btree (cdv_ks_ma);

-- checkin_hdks
CREATE INDEX idx_checkin_hdks_ks_ma ON checkin_hdks USING btree (cki_ks_ma);
CREATE INDEX idx_checkin_hdks_cko_ks_ma ON checkin_hdks USING btree (cko_ks_ma);

-- checkin_khach
CREATE INDEX idx_checkin_khach_sogiayto ON checkin_khach USING btree (ckk_sogiayto);

-- chi_tiet_tt_phong
CREATE INDEX idx_cttt_phong_phong_ma ON chi_tiet_tt_phong USING btree (phong_ma);
CREATE INDEX idx_cttt_phong_ttp_ma ON chi_tiet_tt_phong USING btree (ttp_ma);
CREATE INDEX idx_cttt_phong_kg_ma ON chi_tiet_tt_phong USING btree (kg_ma);

-- chitiethd_dvks
CREATE INDEX idx_cthd_dvks_hdks_ma ON chitiethd_dvks USING btree (hdks_ma);
CREATE INDEX idx_cthd_dvks_dvks_ma ON chitiethd_dvks USING btree (dvks_ma);
CREATE INDEX idx_cthd_dvks_ngay ON chitiethd_dvks USING btree (cthd_dvks_ngay);

-- chitiethd_phong
CREATE INDEX idx_cthd_phong_hdks_ma ON chitiethd_phong USING btree (hdks_ma);
CREATE INDEX idx_cthd_phong_phong_ma ON chitiethd_phong USING btree (phong_ma);
CREATE INDEX idx_cthd_phong_kg_ma ON chitiethd_phong USING btree (kg_ma);

-- chitiettrangthai_hdks
CREATE INDEX idx_cttt_hdks_hdks_ma ON chitiettrangthai_hdks USING btree (hdks_ma);
CREATE INDEX idx_cttt_hdks_ttd_ma ON chitiettrangthai_hdks USING btree (ttd_ma);
CREATE INDEX idx_cttt_hdks_thoidiem ON chitiettrangthai_hdks USING btree (hdks_ma, cttt_hdks_thoidiem DESC);

-- danhgiadichvuks
CREATE INDEX idx_dg_dvks_hdks_ma ON danhgiadichvuks USING btree (hdks_ma);
CREATE INDEX idx_dg_dvks_dvks_ma ON danhgiadichvuks USING btree (dvks_ma);

-- danhgiaphong
CREATE INDEX idx_dg_phong_hdks_ma ON danhgiaphong USING btree (hdks_ma);
CREATE INDEX idx_dg_phong_phong_ma ON danhgiaphong USING btree (phong_ma);

-- danhmucdichvuks
CREATE INDEX idx_dmdichvuks_ks_ma ON danhmucdichvuks USING btree (ks_ma);

-- danhmucphong
CREATE INDEX idx_dmphong_ks_ma ON danhmucphong USING btree (ks_ma);

-- dia_chi
CREATE INDEX idx_dia_chi_xa_ma ON dia_chi USING btree (xa_ma);

-- dichvuks
CREATE INDEX idx_dichvuks_ndv_ma ON dichvuks USING btree (ndv_ma);
CREATE INDEX idx_dichvuks_dmdvks_ma ON dichvuks USING btree (dmdvks_ma);
CREATE INDEX idx_dichvuks_ldvdl_ma ON dichvuks USING btree (ldvdl_ma);

-- dichvuks_hinhanh
CREATE INDEX idx_dichvuks_ha_dvks_ma ON dichvuks_hinhanh USING btree (dvks_ma);

-- dichvuks_khu
CREATE INDEX idx_dichvuks_khu_khu_ma ON dichvuks_khu USING btree (khu_ma);

-- gia_dich_vu
CREATE INDEX idx_gia_dich_vu_dvks_ma ON gia_dich_vu USING btree (dvks_ma);

-- gia_phong
CREATE INDEX idx_gia_phong_phong_ma ON gia_phong USING btree (phong_ma);
CREATE INDEX idx_gia_phong_kg_ma ON gia_phong USING btree (kg_ma);

-- hinhanhdanhgiadichvuks
CREATE INDEX idx_hinhdg_dichvu_danhgia ON hinhanhdanhgiadichvuks USING btree (hdks_ma, dvks_ma, dgdv_ks_thoidiem);

-- hinhanhdanhgiakhachsan
CREATE INDEX idx_hinhdg_khachsan_danhgia ON hinhanhdanhgiakhachsan USING btree (hdks_ma, dgks_loai);

-- hinhanhdanhgiaphong
CREATE INDEX idx_hinhdg_phong_danhgia ON hinhanhdanhgiaphong USING btree (hdks_ma, phong_ma, dgp_thoidiem);

-- hinhanhkhachsan
CREATE INDEX idx_hinhanh_ks_ks_ma ON hinhanhkhachsan USING btree (ks_ma);

-- hinhanhphong
CREATE INDEX idx_hinhanh_phong_phong_ma ON hinhanhphong USING btree (phong_ma);
CREATE UNIQUE INDEX ux_hinhanhphong_anhchinh ON hinhanhphong USING btree (phong_ma) WHERE (haphong_anhchinh IS TRUE);

-- hoadonkhachsan
CREATE INDEX idx_hdks_ks_ma ON hoadonkhachsan USING btree (ks_ma);
CREATE INDEX idx_hdks_pttt_ma ON hoadonkhachsan USING btree (pttt_ma);
CREATE INDEX idx_hdks_lt_ma ON hoadonkhachsan USING btree (lt_ma);
CREATE INDEX idx_hdks_mgg_san_ma ON hoadonkhachsan USING btree (mgg_san_ma);
CREATE INDEX idx_hdks_mgg_ks_ma ON hoadonkhachsan USING btree (mgg_ks_ma);
CREATE INDEX idx_hdks_kh ON hoadonkhachsan USING btree (kh_ma, hdks_thoidiemlaphd DESC);
CREATE INDEX idx_hdks_ks_thoidiem ON hoadonkhachsan USING btree (ks_ma, hdks_thoidiemlaphd DESC);
CREATE INDEX idx_hdks_cho_tt ON hoadonkhachsan USING btree (hdks_hanthanhtoan) WHERE ((hdks_trangthai_tt)::text = 'CHUA_THANH_TOAN'::text);
CREATE INDEX idx_hdks_ttps ON hoadonkhachsan USING btree (hdks_ttps_ma);
CREATE INDEX idx_hdks_phisan_han ON hoadonkhachsan USING btree (hdks_phisan_han) WHERE (hdks_ttps_ma IS NULL);

-- hoantien_ks
CREATE INDEX idx_hoantien_ks_ycxlsc_ks_ma ON hoantien_ks USING btree (ycxlsc_ks_ma);

-- khachhang
CREATE INDEX idx_khachhang_dc_ma ON khachhang USING btree (dc_ma);
CREATE UNIQUE INDEX uq_khachhang_kh_email ON khachhang USING btree (lower((kh_email)::text)) WHERE (kh_email IS NOT NULL);

-- khachsan
CREATE INDEX idx_khachsan_dc_ma ON khachsan USING btree (dc_ma);

-- khu
CREATE INDEX idx_khu_ks_ma ON khu USING btree (ks_ma);

-- kiennghi
CREATE INDEX idx_kiennghi_ks_ma_thoidiem ON kiennghi USING btree (ks_ma, kn_thoidiem DESC);
CREATE INDEX idx_kiennghi_ttkn_ma_thoidiem ON kiennghi USING btree (ttkn_ma, kn_thoidiem DESC);

-- kiennghi_hinhanh
CREATE INDEX idx_kiennghi_hinhanh_kntd_ma ON kiennghi_hinhanh USING btree (kntd_ma);

-- kiennghi_tepdinhkem
CREATE INDEX idx_kiennghi_tepdinhkem_kntd_ma ON kiennghi_tepdinhkem USING btree (kntd_ma);

-- kiennghi_traodoi
CREATE INDEX idx_kiennghi_traodoi_kn_ma_thoidiem ON kiennghi_traodoi USING btree (kn_ma, kntd_thoidiem);
CREATE INDEX idx_kiennghi_traodoi_ks_ma ON kiennghi_traodoi USING btree (ks_ma);
CREATE INDEX idx_kiennghi_traodoi_stmdtl_ma ON kiennghi_traodoi USING btree (stmdtl_ma);

-- lan_thanh_toan
CREATE UNIQUE INDEX uq_ltt_noidung ON lan_thanh_toan USING btree (ltt_noidung);
CREATE UNIQUE INDEX uq_ltt_sepay ON lan_thanh_toan USING btree (ltt_sepay_id) WHERE (ltt_sepay_id IS NOT NULL);
CREATE INDEX idx_ltt_ks_trangthai ON lan_thanh_toan USING btree (ks_ma, ltt_trangthai, ltt_taoluc DESC);
CREATE INDEX idx_ltt_hdks ON lan_thanh_toan USING btree (hdks_ma) WHERE (hdks_ma IS NOT NULL);
CREATE INDEX idx_ltt_dang_giu ON lan_thanh_toan USING btree (ltt_han) WHERE ((ltt_trangthai)::text = 'DANG_GIU'::text);

-- lichtrinh
CREATE INDEX idx_lichtrinh_kh_ma ON lichtrinh USING btree (kh_ma);

-- magiamgiakhachsan
CREATE INDEX idx_mgg_khachsan_ks_ma ON magiamgiakhachsan USING btree (ks_ma);

-- magiamgiasan
CREATE INDEX idx_mgg_san_stmdtl_ma ON magiamgiasan USING btree (stmdtl_ma);

-- minhchungsuco_ks
CREATE INDEX idx_mcsc_ks_ycxlsc_ks_ma ON minhchungsuco_ks USING btree (ycxlsc_ks_ma);

-- nganhdichvu
CREATE INDEX idx_nganhdichvu_ndv_cha ON nganhdichvu USING btree (ndv_cha);

-- phichieckhausan
CREATE INDEX idx_phichieckhau_ndv_ma ON phichieckhausan USING btree (ndv_ma);
CREATE INDEX idx_phichieckhau_stmdtl_ma ON phichieckhausan USING btree (stmdtl_ma);

-- phong
CREATE INDEX idx_phong_tang_stt ON phong USING btree (tang_stt);
CREATE INDEX idx_phong_dmp_ma ON phong USING btree (dmp_ma);
CREATE INDEX idx_phong_lp_ma ON phong USING btree (lp_ma);
CREATE INDEX idx_phong_ndv_ma ON phong USING btree (ndv_ma);
CREATE INDEX idx_phong_so ON phong USING btree (lower((phong_so)::text));

-- phong_da_dat
CREATE INDEX idx_phong_da_dat_kg_ma ON phong_da_dat USING btree (kg_ma);

-- phong_ton_ngay
CREATE INDEX idx_phong_ton_ngay_kg_ma ON phong_ton_ngay USING btree (kg_ma);

-- phuphi_hdks
CREATE INDEX idx_pp_hdks_hdks_ma ON phuphi_hdks USING btree (hdks_ma);

-- phuphihuydonks
CREATE INDEX idx_pphuydon_ks_ks_ma ON phuphihuydonks USING btree (ks_ma);

-- tang
CREATE INDEX idx_tang_khu_ma ON tang USING btree (khu_ma);

-- thanhtoan_hdks
CREATE UNIQUE INDEX uq_tt_noidung ON thanhtoan_hdks USING btree (tt_noidung);
CREATE UNIQUE INDEX uq_tt_giaodich ON thanhtoan_hdks USING btree (tt_ma_giaodich) WHERE (tt_ma_giaodich IS NOT NULL);
CREATE UNIQUE INDEX uq_tt_da_tt ON thanhtoan_hdks USING btree (hdks_ma) WHERE ((tt_trangthai)::text = 'DA_THANH_TOAN'::text);
CREATE INDEX idx_tt_don ON thanhtoan_hdks USING btree (hdks_ma, tt_taoluc DESC);

-- thanhtoan_phisan
CREATE UNIQUE INDEX uq_ttps_noidung ON thanhtoan_phisan USING btree (ttps_noidung) WHERE (ttps_noidung IS NOT NULL);
CREATE UNIQUE INDEX uq_ttps_giaodich ON thanhtoan_phisan USING btree (ttps_ma_giaodich) WHERE (ttps_ma_giaodich IS NOT NULL);
CREATE INDEX idx_ttps_stmdtl ON thanhtoan_phisan USING btree (stmdtl_ma, ttps_ky DESC);
CREATE INDEX idx_ttps_ks ON thanhtoan_phisan USING btree (ks_ma, ttps_ky DESC);
CREATE UNIQUE INDEX uq_ttps_ks_mo ON thanhtoan_phisan USING btree (ks_ma) WHERE ((ttps_trangthai)::text = 'CHUA_THANH_TOAN'::text);
CREATE INDEX idx_ttps_han ON thanhtoan_phisan USING btree (ttps_han) WHERE ((ttps_trangthai)::text = 'CHUA_THANH_TOAN'::text);

-- thongbao_admin
CREATE INDEX idx_thongbao_admin_stmdtl_ma ON thongbao_admin USING btree (stmdtl_ma);
CREATE INDEX idx_thongbao_admin_thoidiem ON thongbao_admin USING btree (tba_thoidiem DESC);

-- thongbao_admin_hinhanh
CREATE INDEX idx_thongbao_admin_hinhanh_tba_ma ON thongbao_admin_hinhanh USING btree (tba_ma);

-- thongbao_admin_ks
CREATE INDEX idx_thongbao_admin_ks_ks_ma ON thongbao_admin_ks USING btree (ks_ma);

-- thongbao_admin_tepdinhkem
CREATE INDEX idx_thongbao_admin_tepdinhkem_tba_ma ON thongbao_admin_tepdinhkem USING btree (tba_ma);

-- thongbao_ks
CREATE INDEX idx_thongbao_ks_ks_ma ON thongbao_ks USING btree (ks_ma);

-- thongtinnhantien_khachsan
CREATE INDEX idx_ttnt_ks_ks_ma ON thongtinnhantien_khachsan USING btree (ks_ma);
CREATE UNIQUE INDEX uq_ttnt_ks_macdinh ON thongtinnhantien_khachsan USING btree (ks_ma) WHERE ttnt_ks_macdinh;

-- webhook_sepay_log
CREATE INDEX idx_whl_stmdtl ON webhook_sepay_log USING btree (whl_stmdtl_ma);

-- xa
CREATE INDEX idx_xa_th_ma ON xa USING btree (th_ma);

-- yeucauxulysuco_ks
CREATE INDEX idx_ycxlsc_ks_hdks_ma ON yeucauxulysuco_ks USING btree (hdks_ma);

-- ---------------------------------------------------------------------------
-- CHÚ THÍCH ĐỐI TƯỢNG (COMMENT ON)
-- ---------------------------------------------------------------------------
COMMENT ON TABLE checkin_dvks IS 'Khách đã dùng THỰC TẾ từng lượt dịch vụ của đơn: 1 dòng = 1 lượt; xoá khi huỷ nhận nhầm.';
COMMENT ON COLUMN checkin_dvks.cdv_ngay IS 'Ngày dùng dịch vụ - trùng `chitiethd_dvks.cthd_dvks_ngay` (nằm trong FK composite).';
COMMENT ON COLUMN checkin_dvks.cdv_donvi IS 'Số thứ tự lượt trong dòng dịch vụ (1..cthd_dvks_soluong); PK chặn nhận trùng một lượt.';
COMMENT ON COLUMN checkin_dvks.cdv_luc IS 'Thời điểm lễ tân bấm nhận dịch vụ, giờ server; KHÔNG phải giờ bắt đầu khung phục vụ.';
COMMENT ON COLUMN checkin_dvks.cdv_ghi_chu IS 'Ghi chú của lần nhận lượt này (tối đa 500 ký tự sau trim).';
COMMENT ON COLUMN checkin_dvks.cdv_ks_ma IS 'Khách sạn ghi nhận (lấy từ token); NULL nếu khách sạn bị xoá.';
COMMENT ON COLUMN checkin_dvks.cdv_capnhat IS 'Lần cập nhật gần nhất của dòng (đối soát; không tham gia công thức nào).';
COMMENT ON TABLE checkin_hdks IS 'Nhận phòng THỰC TẾ theo suất (hdks_ma, pdd_donvi): khách đã tới lúc nào, mấy người, ghi chú; xoá khi huỷ nhận nhầm.';
COMMENT ON COLUMN checkin_hdks.pdd_donvi IS 'Số thứ tự suất trong đơn - cùng nghĩa `phong_da_dat.pdd_donvi` (TON-06).';
COMMENT ON COLUMN checkin_hdks.cki_luc IS 'Thời điểm lễ tân bấm nhận phòng, giờ server; KHÔNG phải giờ nhận phòng theo khung giờ (kg_checkin).';
COMMENT ON COLUMN checkin_hdks.cki_so_khach IS 'Số khách thực tế của suất (>= 1); vượt `phong.phong_succhua` chỉ cảnh báo, không chặn (CI-09).';
COMMENT ON COLUMN checkin_hdks.cki_ghi_chu IS 'Ghi chú chung của lần nhận phòng (áp cho mọi suất lưu cùng lượt).';
COMMENT ON COLUMN checkin_hdks.cki_ks_ma IS 'Khách sạn ghi nhận (lấy từ token); NULL nếu khách sạn bị xoá.';
COMMENT ON COLUMN checkin_hdks.cki_capnhat IS 'Lần cập nhật gần nhất của dòng (đối soát; không tham gia công thức nào).';
COMMENT ON COLUMN checkin_hdks.cko_luc IS 'Thời điểm lễ tân bấm trả phòng, giờ server; NULL = suất còn đang ở (CI-14).';
COMMENT ON COLUMN checkin_hdks.cko_ghi_chu IS 'Ghi chú của lần trả phòng (áp cho mọi suất lưu cùng lượt).';
COMMENT ON COLUMN checkin_hdks.cko_ks_ma IS 'Khách sạn ghi nhận trả phòng (lấy từ token); NULL nếu khách sạn bị xoá.';
COMMENT ON TABLE checkin_khach IS 'Khách lưu trú THỰC TẾ của từng suất đã nhận phòng: 1 dòng = 1 khách; xoá theo suất khi huỷ nhận phòng.';
COMMENT ON COLUMN checkin_khach.pdd_donvi IS 'Số thứ tự suất trong đơn - cùng nghĩa `phong_da_dat.pdd_donvi` (TON-06).';
COMMENT ON COLUMN checkin_khach.ckk_stt IS 'Thứ tự khách trong suất (1..n), đánh lại mỗi lần lưu danh sách; khách đầu là người đại diện.';
COMMENT ON COLUMN checkin_khach.ckk_hoten IS 'Họ tên khách lưu trú, tối đa 50 ký tự.';
COMMENT ON COLUMN checkin_khach.ckk_loaigiayto IS 'Loại giấy tờ: CCCD | HOCHIEU | KHAC (CI-21).';
COMMENT ON COLUMN checkin_khach.ckk_sogiayto IS 'Số giấy tờ; CCCD đúng 12 chữ số, hộ chiếu 6-12 chữ/số, khác 3-20 ký tự; không trùng trong một suất.';
COMMENT ON COLUMN checkin_khach.ckk_ngaysinh IS 'Ngày sinh (chỉ ngày, không giờ).';
COMMENT ON COLUMN checkin_khach.ckk_gioitinh IS 'Giới tính: NAM | NU | KHAC.';
COMMENT ON COLUMN checkin_khach.ckk_quoctich IS 'Quốc tịch, mặc định "Việt Nam", tối đa 50 ký tự.';
COMMENT ON COLUMN checkin_khach.ckk_quequan IS 'Quê quán (nhập tay), tối đa 200 ký tự.';
COMMENT ON COLUMN checkin_khach.ckk_thuongtru IS 'Địa chỉ thường trú (nhập tay), tối đa 200 ký tự.';
COMMENT ON COLUMN checkin_khach.ckk_capnhat IS 'Lần cập nhật gần nhất của dòng (đối soát; không tham gia công thức nào).';
COMMENT ON COLUMN chitiethd_dvks.cthd_dvks_ngay IS 'Ngày dùng dịch vụ; nằm trong khoá chính nên cùng dịch vụ được đặt nhiều ngày.';
COMMENT ON COLUMN chitiethd_dvks.cthd_dvks_dongia IS 'Đơn giá KHÁCH TRẢ (đã gồm phí sàn — GIA-01..08).';
COMMENT ON COLUMN chitiethd_dvks.cthd_dvks_giathue IS 'Đơn giá KHÁCH SẠN NHẬN (gia_dich_vu.gdv_gia lúc đặt).';
COMMENT ON COLUMN chitiethd_phong.cthd_phong_ngay IS 'Ngày thuê của dòng (chip ngày trên UI). Nằm trong khoá chính nên cùng phòng/khung giờ được đặt nhiều ngày.';
COMMENT ON COLUMN chitiethd_phong.cthd_phong_soluong IS 'Số phòng của dòng; phong_thanhtien = cthd_phong_soluong × cthd_phong_dongia.';
COMMENT ON COLUMN chitiethd_phong.cthd_phong_dongia IS 'Đơn giá KHÁCH TRẢ (đã gồm phí sàn — GIA-01..08).';
COMMENT ON COLUMN chitiethd_phong.cthd_phong_giathue IS 'Đơn giá KHÁCH SẠN NHẬN (gia_phong.gp_giathue lúc đặt).';
COMMENT ON COLUMN hoadonkhachsan.hdks_phisan IS 'Phi san cua don = SUM(so luong x (don gia khach tra - gia khach san nhan)), snapshot luc dat';
COMMENT ON COLUMN hoadonkhachsan.pttt_ma IS 'Phương thức thanh toán; NULL = đơn online chưa chọn/chưa thanh toán.';
COMMENT ON COLUMN hoadonkhachsan.kh_ma IS 'Khách đặt phòng (bắt buộc — đặt phòng phải đăng nhập). FK có index qua idx_hdks_kh.';
COMMENT ON COLUMN hoadonkhachsan.hdks_tenkhach IS 'Snapshot tên khách lúc đặt; khách sửa hồ sơ sau này không làm đổi đơn cũ.';
COMMENT ON COLUMN hoadonkhachsan.hdks_sdt IS 'Snapshot SĐT lúc đặt (liên hệ khách sạn ↔ khách).';
COMMENT ON COLUMN hoadonkhachsan.hdks_email IS 'Snapshot email lúc đặt.';
COMMENT ON COLUMN hoadonkhachsan.hdks_tongtienphong IS 'Tổng tiền phòng của đơn (hdks_tongtiendichvu đã có cho phân dịch vụ).';
COMMENT ON TABLE lan_thanh_toan IS 'Sổ mỗi lần cấp mã QR thanh toán cho khách; giữ mã TT vĩnh viễn kể cả khi đơn tạm bị xoá (TT-01..TT-14).';
COMMENT ON COLUMN lan_thanh_toan.ltt_ma IS 'Mã thanh toán TT######## — cấp từ bảng này để không bao giờ tái sử dụng (TT-01).';
COMMENT ON COLUMN lan_thanh_toan.hdks_ma IS 'Đơn tạm giữ chỗ lúc cấp mã; NULL/đơn đã xoá là dấu hiệu tiền về muộn (TT-08).';
COMMENT ON COLUMN lan_thanh_toan.ltt_trangthai IS 'DANG_GIU → DA_THANH_TOAN | DA_HUY | HET_HAN | TRA_TRE → DA_HOAN_TIEN | BO_QUA.';
COMMENT ON COLUMN lan_thanh_toan.ltt_ghichu IS 'Ghi chú của khách sạn khi đánh dấu đã hoàn tiền / bỏ qua (TT-10).';
COMMENT ON COLUMN phong.phong_so IS 'Số/mã phòng vật lý (VD AA.104). Bắt buộc với phòng độc lập và phòng vật lý; được trống với phòng đại diện.';
COMMENT ON COLUMN phong.phong_dientich IS 'Diá»‡n tÃ­ch phÃ²ng (mÂ²); NULL = chÆ°a khai bÃ¡o';
COMMENT ON TABLE phong_da_dat IS 'Phòng VẬT LÝ đã bị chiếm theo (phòng, khung giờ, ngày) cho một suất của đơn; xoá khi huỷ đơn/quá hạn.';
COMMENT ON COLUMN phong_da_dat.phong_ma IS 'Phòng vật lý (phong.is_dai_dien IS NOT TRUE): phòng con của nhóm hoặc phòng độc lập.';
COMMENT ON COLUMN phong_da_dat.pdd_ngay IS 'Ngày nhận của khung giờ (khung qua đêm tính theo ngày nhận — TON-08).';
COMMENT ON COLUMN phong_da_dat.pdd_donvi IS 'Số thứ tự suất trong một dòng chitiethd_phong (1..cthd_phong_soluong) — TON-06.';
COMMENT ON COLUMN phong_da_dat.pdd_capnhat IS 'Lần ghi nhận gần nhất (đối soát; không tham gia công thức tính tồn).';
COMMENT ON TABLE phong_ton_ngay IS 'Số suất phòng ĐÃ BÁN theo (phòng, khung giờ, ngày); thiếu dòng = chưa bán suất nào.';
COMMENT ON COLUMN phong_ton_ngay.ptn_daban IS 'Số phòng đã bán; còn lại = GREATEST(gia_phong.so_luong của dòng giá phủ ngày − ptn_daban, 0).';
COMMENT ON COLUMN phong_ton_ngay.ptn_capnhat IS 'Lần cập nhật gần nhất của dòng tồn (đối soát; không tham gia công thức tính tồn).';

-- ===========================================================================
-- HẾT
-- ===========================================================================
