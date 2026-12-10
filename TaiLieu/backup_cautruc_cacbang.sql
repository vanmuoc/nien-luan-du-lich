--
-- PostgreSQL database dump
--

\restrict e7HYbhfg5X8RuYPocXqiySJd2tXaNUsmDal8mJmDa8IuIuC3zQkmzAyYjmJepjx

-- Dumped from database version 18.6
-- Dumped by pg_dump version 18.6

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: check_duplicate_room_name(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.check_duplicate_room_name() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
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
$$;


ALTER FUNCTION public.check_duplicate_room_name() OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: bf_co_douong; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.bf_co_douong (
    bf_ma character varying(10) NOT NULL,
    du_ma character varying(10) NOT NULL
);


ALTER TABLE public.bf_co_douong OWNER TO postgres;

--
-- Name: bf_co_mon; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.bf_co_mon (
    bf_ma character varying(10) NOT NULL,
    mon_ma character varying(10) NOT NULL
);


ALTER TABLE public.bf_co_mon OWNER TO postgres;

--
-- Name: buffet; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.buffet (
    bf_ma character varying(10) NOT NULL,
    bf_ten character varying(50) NOT NULL,
    bf_mota text,
    bf_hinhanh text,
    bf_luotxem integer DEFAULT 0,
    bf_luotthich integer DEFAULT 0,
    bf_luotmua integer DEFAULT 0,
    bf_soluongtoidangay integer,
    nh_ma character varying(10) NOT NULL,
    ndv_ma character varying(10) NOT NULL,
    CONSTRAINT chk_bf_lm CHECK ((bf_luotmua >= 0)),
    CONSTRAINT chk_bf_lt CHECK ((bf_luotthich >= 0)),
    CONSTRAINT chk_bf_lx CHECK ((bf_luotxem >= 0)),
    CONSTRAINT chk_bf_sl CHECK (((bf_soluongtoidangay IS NULL) OR (bf_soluongtoidangay >= 0)))
);


ALTER TABLE public.buffet OWNER TO postgres;

--
-- Name: chi_tiet_tt_duyet_phong; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chi_tiet_tt_duyet_phong (
    phong_ma character varying(10) NOT NULL,
    ttdp_ma character varying(10) NOT NULL,
    id integer NOT NULL,
    thoigian timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    yeu_cau_ks text,
    phan_hoi_san text
);


ALTER TABLE public.chi_tiet_tt_duyet_phong OWNER TO postgres;

--
-- Name: chi_tiet_tt_duyet_phong_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.chi_tiet_tt_duyet_phong_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.chi_tiet_tt_duyet_phong_id_seq OWNER TO postgres;

--
-- Name: chi_tiet_tt_duyet_phong_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.chi_tiet_tt_duyet_phong_id_seq OWNED BY public.chi_tiet_tt_duyet_phong.id;


--
-- Name: chi_tiet_tt_phong; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chi_tiet_tt_phong (
    ttp_thoidiembd date NOT NULL,
    ttp_thoidiemkt date NOT NULL,
    phong_ma character varying(10) NOT NULL,
    ttp_ma character varying(10) NOT NULL,
    kg_ma character varying(10) NOT NULL,
    CONSTRAINT chk_cttt_phong_tg CHECK ((ttp_thoidiemkt >= ttp_thoidiembd))
);


ALTER TABLE public.chi_tiet_tt_phong OWNER TO postgres;

--
-- Name: chitiethd_bf; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chitiethd_bf (
    cthd_bf_soluong integer,
    cthd_bf_thanhtien numeric(15,2),
    cthd_bf_ghichu text,
    hdnh_ma character varying(10) NOT NULL,
    bf_ma character varying(10) NOT NULL,
    lvbf_ma character varying(10) NOT NULL,
    CONSTRAINT chitiethd_bf_cthd_bf_soluong_check CHECK ((cthd_bf_soluong > 0))
);


ALTER TABLE public.chitiethd_bf OWNER TO postgres;

--
-- Name: chitiethd_douong; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chitiethd_douong (
    cthd_du_soluong integer,
    cthd_du_thanhtien numeric(15,2),
    cthd_du_ghichu text,
    hdnh_ma character varying(10) NOT NULL,
    du_ma character varying(10) NOT NULL,
    sizedu_ma character varying(10) NOT NULL,
    CONSTRAINT chitiethd_douong_cthd_du_soluong_check CHECK ((cthd_du_soluong > 0))
);


ALTER TABLE public.chitiethd_douong OWNER TO postgres;

--
-- Name: chitiethd_dvks; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chitiethd_dvks (
    cthd_dvks_soluong integer,
    cthd_dvks_thanhtien numeric(15,2),
    cthd_dvks_mota text,
    hdks_ma character varying(10) NOT NULL,
    dvks_ma character varying(10) NOT NULL,
    CONSTRAINT chitiethd_dvks_cthd_dvks_soluong_check CHECK ((cthd_dvks_soluong > 0))
);


ALTER TABLE public.chitiethd_dvks OWNER TO postgres;

--
-- Name: chitiethd_mon; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chitiethd_mon (
    cthd_mon_soluong integer,
    cthd_mon_thanhtien numeric(15,2),
    cthd_mon_ghichu text,
    hdnh_ma character varying(10) NOT NULL,
    mon_ma character varying(10) NOT NULL,
    sizema_ma character varying(10) NOT NULL,
    CONSTRAINT chitiethd_mon_cthd_mon_soluong_check CHECK ((cthd_mon_soluong > 0))
);


ALTER TABLE public.chitiethd_mon OWNER TO postgres;

--
-- Name: chitiethd_phong; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chitiethd_phong (
    phong_thanhtien numeric(15,2),
    phong_ghichu text,
    hdks_ma character varying(10) NOT NULL,
    phong_ma character varying(10) NOT NULL,
    kg_ma character varying(10) NOT NULL
);


ALTER TABLE public.chitiethd_phong OWNER TO postgres;

--
-- Name: chitiethd_sanh; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chitiethd_sanh (
    cthd_sanh_thanhtien numeric(15,2),
    cthd_sanh_ghichu text,
    hdks_ma character varying(10) NOT NULL,
    sanh_ma character varying(10) NOT NULL,
    kgs_ma character varying(10) NOT NULL
);


ALTER TABLE public.chitiethd_sanh OWNER TO postgres;

--
-- Name: chitiethoadondiemthamquan; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chitiethoadondiemthamquan (
    cthd_dtq_soluong integer,
    cthd_dtq_thanhtien numeric(15,2),
    cthd_dtq_ghichu text,
    hd_kdl_ma character varying(10) NOT NULL,
    dtq_ma character varying(10) NOT NULL,
    dtv_ma character varying(10) NOT NULL,
    CONSTRAINT chitiethoadondiemthamquan_cthd_dtq_soluong_check CHECK ((cthd_dtq_soluong > 0))
);


ALTER TABLE public.chitiethoadondiemthamquan OWNER TO postgres;

--
-- Name: chitietkhomgg_khachsan; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chitietkhomgg_khachsan (
    mgg_ks_ma character varying(10) NOT NULL,
    kh_ma character varying(10) NOT NULL
);


ALTER TABLE public.chitietkhomgg_khachsan OWNER TO postgres;

--
-- Name: chitietkhomgg_khudulich; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chitietkhomgg_khudulich (
    mgg_kdl_ma character varying(10) NOT NULL,
    kh_ma character varying(10) NOT NULL
);


ALTER TABLE public.chitietkhomgg_khudulich OWNER TO postgres;

--
-- Name: chitietkhomgg_nhahang; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chitietkhomgg_nhahang (
    mgg_nh_ma character varying(10) NOT NULL,
    kh_ma character varying(10) NOT NULL
);


ALTER TABLE public.chitietkhomgg_nhahang OWNER TO postgres;

--
-- Name: chitietkhomgg_san; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chitietkhomgg_san (
    mgg_san_ma character varying(10) NOT NULL,
    kh_ma character varying(10) NOT NULL
);


ALTER TABLE public.chitietkhomgg_san OWNER TO postgres;

--
-- Name: chitiettrangthai_hdkdl; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chitiettrangthai_hdkdl (
    cttt_hdkdl_thoidiem timestamp without time zone NOT NULL,
    cttt_hdkdl_ghichu text,
    hd_kdl_ma character varying(10) NOT NULL,
    ttd_ma character varying(10) NOT NULL
);


ALTER TABLE public.chitiettrangthai_hdkdl OWNER TO postgres;

--
-- Name: chitiettrangthai_hdks; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chitiettrangthai_hdks (
    cttt_hdks_thoidiem timestamp without time zone NOT NULL,
    cttt_hdks_ghichu text,
    hdks_ma character varying(10) NOT NULL,
    ttd_ma character varying(10) NOT NULL
);


ALTER TABLE public.chitiettrangthai_hdks OWNER TO postgres;

--
-- Name: chitiettrangthai_hdnh; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chitiettrangthai_hdnh (
    cttt_hdnh_thoidiem timestamp without time zone NOT NULL,
    cttt_hdnh_ghichu text,
    hdnh_ma character varying(10) NOT NULL,
    ttd_ma character varying(10) NOT NULL
);


ALTER TABLE public.chitiettrangthai_hdnh OWNER TO postgres;

--
-- Name: chitiettrangthailichtrinh; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chitiettrangthailichtrinh (
    ctttlt_thoidiem timestamp without time zone NOT NULL,
    ctttlt_ghichu text,
    lt_ma character varying(10) NOT NULL,
    ttlt_ma character varying(10) NOT NULL
);


ALTER TABLE public.chitiettrangthailichtrinh OWNER TO postgres;

--
-- Name: chitiettrangthaisanh; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chitiettrangthaisanh (
    cttts_thoidiembd date NOT NULL,
    cttts_thoidiemkt date NOT NULL,
    sanh_ma character varying(10) NOT NULL,
    tts_ma character varying(10) NOT NULL,
    kgs_ma character varying(10) NOT NULL,
    CONSTRAINT chk_cttts_tg CHECK ((cttts_thoidiemkt >= cttts_thoidiembd))
);


ALTER TABLE public.chitiettrangthaisanh OWNER TO postgres;

--
-- Name: danhgiabf; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.danhgiabf (
    dgbf_thoidiem timestamp without time zone NOT NULL,
    dgbf_sao integer,
    dgbf_noidung text,
    dgbf_phanhoi text,
    hdnh_ma character varying(10) NOT NULL,
    bf_ma character varying(10) NOT NULL,
    CONSTRAINT danhgiabf_dgbf_sao_check CHECK (((dgbf_sao >= 1) AND (dgbf_sao <= 5)))
);


ALTER TABLE public.danhgiabf OWNER TO postgres;

--
-- Name: danhgiadichvuks; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.danhgiadichvuks (
    dgdv_ks_thoidiem timestamp without time zone NOT NULL,
    dgdv_ks_sao integer,
    dgdv_ks_noidung text,
    dgdv_ks_phanhoi text,
    hdks_ma character varying(10) NOT NULL,
    dvks_ma character varying(10) NOT NULL,
    CONSTRAINT danhgiadichvuks_dgdv_ks_sao_check CHECK (((dgdv_ks_sao >= 1) AND (dgdv_ks_sao <= 5)))
);


ALTER TABLE public.danhgiadichvuks OWNER TO postgres;

--
-- Name: danhgiadiemthamquan; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.danhgiadiemthamquan (
    dgdtq_thoidiem timestamp without time zone NOT NULL,
    dgdtq_sao integer,
    dgdtq_noidung text,
    dgdtq_phanhoi text,
    hd_kdl_ma character varying(10) NOT NULL,
    dtq_ma character varying(10) NOT NULL,
    CONSTRAINT danhgiadiemthamquan_dgdtq_sao_check CHECK (((dgdtq_sao >= 1) AND (dgdtq_sao <= 5)))
);


ALTER TABLE public.danhgiadiemthamquan OWNER TO postgres;

--
-- Name: danhgiadouong; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.danhgiadouong (
    dgdu_thoidiem timestamp without time zone NOT NULL,
    dgdu_sao integer,
    dgdu_noidung text,
    dgdu_phanhoi text,
    hdnh_ma character varying(10) NOT NULL,
    du_ma character varying(10) NOT NULL,
    CONSTRAINT danhgiadouong_dgdu_sao_check CHECK (((dgdu_sao >= 1) AND (dgdu_sao <= 5)))
);


ALTER TABLE public.danhgiadouong OWNER TO postgres;

--
-- Name: danhgiakdl; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.danhgiakdl (
    dgdvkdl_thoidiem timestamp without time zone NOT NULL,
    dgdvkdl_sao integer,
    dgdvkdl_noidung text,
    dgdvkdl_phanhoi text,
    hd_kdl_ma character varying(10) NOT NULL,
    dvkdl_ma character varying(10) NOT NULL,
    CONSTRAINT danhgiakdl_dgdvkdl_sao_check CHECK (((dgdvkdl_sao >= 1) AND (dgdvkdl_sao <= 5)))
);


ALTER TABLE public.danhgiakdl OWNER TO postgres;

--
-- Name: danhgiamon; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.danhgiamon (
    dsm_thoidiem timestamp without time zone NOT NULL,
    dsm_sao integer,
    dsm_noidung text,
    dsm_phanhoi text,
    mon_ma character varying(10) NOT NULL,
    hdnh_ma character varying(10) NOT NULL,
    CONSTRAINT danhgiamon_dsm_sao_check CHECK (((dsm_sao >= 1) AND (dsm_sao <= 5)))
);


ALTER TABLE public.danhgiamon OWNER TO postgres;

--
-- Name: danhgiaphong; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.danhgiaphong (
    dgp_thoidiem timestamp without time zone NOT NULL,
    dgp_sao integer,
    dgp_noidung text,
    dgp_phanhoi text,
    hdks_ma character varying(10) NOT NULL,
    phong_ma character varying(10) NOT NULL,
    CONSTRAINT danhgiaphong_dgp_sao_check CHECK (((dgp_sao >= 1) AND (dgp_sao <= 5)))
);


ALTER TABLE public.danhgiaphong OWNER TO postgres;

--
-- Name: danhgiasanh; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.danhgiasanh (
    dgs_thoidiem timestamp without time zone NOT NULL,
    dgs_sao integer,
    dgs_noidung text,
    dgs_phanhoi text,
    hdks_ma character varying(10) NOT NULL,
    sanh_ma character varying(10) NOT NULL,
    CONSTRAINT danhgiasanh_dgs_sao_check CHECK (((dgs_sao >= 1) AND (dgs_sao <= 5)))
);


ALTER TABLE public.danhgiasanh OWNER TO postgres;

--
-- Name: danhmucdichvuks; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.danhmucdichvuks (
    dmdvks_ma character varying(10) NOT NULL,
    dmdvks_ten character varying(50) NOT NULL,
    dmdvks_icon text,
    dmdvks_mota text,
    dmdvks_danhgia integer,
    ks_ma character varying(10) NOT NULL,
    CONSTRAINT chk_dmdvks_dg CHECK (((dmdvks_danhgia IS NULL) OR ((dmdvks_danhgia >= 1) AND (dmdvks_danhgia <= 5))))
);


ALTER TABLE public.danhmucdichvuks OWNER TO postgres;

--
-- Name: danhmucdiemthamquan; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.danhmucdiemthamquan (
    dmdtq_ma character varying(10) NOT NULL,
    dmdtq_ten character varying(50) NOT NULL,
    dmdtq_mota text,
    dmdtq_icon text,
    kdl_ma character varying(10) NOT NULL
);


ALTER TABLE public.danhmucdiemthamquan OWNER TO postgres;

--
-- Name: danhmucdouong; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.danhmucdouong (
    dmdu_ma character varying(10) NOT NULL,
    dmdu_mota text,
    dmdu_ten character varying(50) NOT NULL,
    dmdu_icon text,
    dmdu_danhgia integer,
    nh_ma character varying(10) NOT NULL,
    CONSTRAINT chk_dmdouong_dg CHECK (((dmdu_danhgia IS NULL) OR ((dmdu_danhgia >= 1) AND (dmdu_danhgia <= 5))))
);


ALTER TABLE public.danhmucdouong OWNER TO postgres;

--
-- Name: danhmucdv_kdl; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.danhmucdv_kdl (
    dmdvkdl_ma character varying(10) NOT NULL,
    dmdvkdl_ten character varying(50) NOT NULL,
    dmdvkdl_mota text,
    dmdvkdl_icon text,
    kdl_ma character varying(10) NOT NULL
);


ALTER TABLE public.danhmucdv_kdl OWNER TO postgres;

--
-- Name: danhmucmon; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.danhmucmon (
    dmm_ma character varying(10) NOT NULL,
    dmm_ten character varying(50) NOT NULL,
    dmm_mota text,
    dmm_icon text,
    dmm_danhgia integer,
    nh_ma character varying(10) NOT NULL,
    CONSTRAINT chk_dmmon_dg CHECK (((dmm_danhgia IS NULL) OR ((dmm_danhgia >= 1) AND (dmm_danhgia <= 5))))
);


ALTER TABLE public.danhmucmon OWNER TO postgres;

--
-- Name: danhmucphong; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.danhmucphong (
    dmp_ma character varying(10) NOT NULL,
    dmp_ten character varying(50) NOT NULL,
    dmp_mota text,
    dmp_icon text,
    dmp_danhgia integer,
    ks_ma character varying(10) NOT NULL,
    CONSTRAINT chk_dmphong_dg CHECK (((dmp_danhgia IS NULL) OR ((dmp_danhgia >= 1) AND (dmp_danhgia <= 5))))
);


ALTER TABLE public.danhmucphong OWNER TO postgres;

--
-- Name: dia_chi; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.dia_chi (
    dc_ma character varying(10) NOT NULL,
    dc_mota text,
    dc_gps text,
    xa_ma character varying(10) NOT NULL
);


ALTER TABLE public.dia_chi OWNER TO postgres;

--
-- Name: dichvu_kdl; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.dichvu_kdl (
    dvkdl_ma character varying(10) NOT NULL,
    dvkdl_ten character varying(50) NOT NULL,
    dvkdl_mota text,
    dvkdl_luotmua integer DEFAULT 0,
    dvkdl_luotxem integer DEFAULT 0,
    dvkdl_luotthich integer DEFAULT 0,
    dvkdl_danhgia integer,
    dvkdl_khunggiobatdauphucvu time without time zone,
    dvkdl_khunggiothoiphucvu time without time zone,
    dvkdl_soveconlaitrongngay integer DEFAULT 0,
    ndv_ma character varying(10) NOT NULL,
    dmdvkdl_ma character varying(10) NOT NULL,
    ldvkdl_ma character varying(10) NOT NULL,
    CONSTRAINT chk_dvkdl_dg CHECK (((dvkdl_danhgia IS NULL) OR ((dvkdl_danhgia >= 1) AND (dvkdl_danhgia <= 5)))),
    CONSTRAINT chk_dvkdl_lm CHECK ((dvkdl_luotmua >= 0)),
    CONSTRAINT chk_dvkdl_lt CHECK ((dvkdl_luotthich >= 0)),
    CONSTRAINT chk_dvkdl_lx CHECK ((dvkdl_luotxem >= 0)),
    CONSTRAINT chk_dvkdl_sv CHECK ((dvkdl_soveconlaitrongngay >= 0))
);


ALTER TABLE public.dichvu_kdl OWNER TO postgres;

--
-- Name: dichvuks; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.dichvuks (
    dvks_ma character varying(10) NOT NULL,
    dvks_ten character varying(50) NOT NULL,
    dvks_mota text,
    dvks_khunggiobatdauphucvu time without time zone,
    dvks_khunggiothoiphucvu time without time zone,
    dvks_danhgia integer,
    dvks_luotxem integer DEFAULT 0,
    dvks_luotthich integer DEFAULT 0,
    dvks_luotmua integer DEFAULT 0,
    dvks_soluotphucphutoidatrongngay integer DEFAULT 0,
    ndv_ma character varying(10) NOT NULL,
    dmdvks_ma character varying(10),
    ldvdl_ma character varying(10),
    CONSTRAINT chk_dvks_dg CHECK (((dvks_danhgia IS NULL) OR ((dvks_danhgia >= 1) AND (dvks_danhgia <= 5)))),
    CONSTRAINT chk_dvks_lm CHECK ((dvks_luotmua >= 0)),
    CONSTRAINT chk_dvks_lt CHECK ((dvks_luotthich >= 0)),
    CONSTRAINT chk_dvks_lx CHECK ((dvks_luotxem >= 0)),
    CONSTRAINT chk_dvks_sl CHECK ((dvks_soluotphucphutoidatrongngay >= 0))
);


ALTER TABLE public.dichvuks OWNER TO postgres;

--
-- Name: dichvuks_hinhanh; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.dichvuks_hinhanh (
    dvksha_ma character varying(10) NOT NULL,
    dvksha_link text,
    dvksha_anhchinh boolean,
    dvksha_mota text,
    dvksha_sothutu integer,
    dvks_ma character varying(10) NOT NULL
);


ALTER TABLE public.dichvuks_hinhanh OWNER TO postgres;

--
-- Name: diem_tham_quan; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.diem_tham_quan (
    dtq_ma character varying(10) NOT NULL,
    dtq_ten character varying(50) NOT NULL,
    dtq_mota text,
    dtq_soveconlaitrongngay integer,
    dtq_luotxem integer DEFAULT 0,
    dtq_luotthich integer DEFAULT 0,
    dtq_luotmua integer DEFAULT 0,
    dtq_khunggiobatdauphucvu time without time zone,
    dtq_khunggiothoiphucvu time without time zone,
    kdv_ma character varying(10) NOT NULL,
    dmdtq_ma character varying(10) NOT NULL,
    ldtq_ma character varying(10) NOT NULL,
    ndv_ma character varying(10) NOT NULL,
    CONSTRAINT chk_dtq_lm CHECK ((dtq_luotmua >= 0)),
    CONSTRAINT chk_dtq_lt CHECK ((dtq_luotthich >= 0)),
    CONSTRAINT chk_dtq_lx CHECK ((dtq_luotxem >= 0)),
    CONSTRAINT chk_dtq_sv CHECK (((dtq_soveconlaitrongngay IS NULL) OR (dtq_soveconlaitrongngay >= 0)))
);


ALTER TABLE public.diem_tham_quan OWNER TO postgres;

--
-- Name: dmp_hinhanh; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.dmp_hinhanh (
    dmpha_ma character varying(10) NOT NULL,
    dmpha_link text,
    dmpha_anhchinh boolean,
    dmpha_mota text,
    dmp_ma character varying(10) NOT NULL
);


ALTER TABLE public.dmp_hinhanh OWNER TO postgres;

--
-- Name: doi_tuong_ve; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.doi_tuong_ve (
    dtv_ma character varying(10) NOT NULL,
    dtv_ten character varying(50) NOT NULL,
    dtv_mota text
);


ALTER TABLE public.doi_tuong_ve OWNER TO postgres;

--
-- Name: douong; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.douong (
    du_ma character varying(10) NOT NULL,
    du_ten character varying(50) NOT NULL,
    du_mota text,
    du_danhgia integer,
    du_luotxem integer DEFAULT 0,
    du_luotthich integer DEFAULT 0,
    dv_luotban integer DEFAULT 0,
    dv_soconlaitrongngay integer,
    dmdu_ma character varying(10) NOT NULL,
    ldu_ma character varying(10) NOT NULL,
    ndv_ma character varying(10) NOT NULL,
    CONSTRAINT chk_du_dg CHECK (((du_danhgia IS NULL) OR ((du_danhgia >= 1) AND (du_danhgia <= 5)))),
    CONSTRAINT chk_du_lb CHECK ((dv_luotban >= 0)),
    CONSTRAINT chk_du_lt CHECK ((du_luotthich >= 0)),
    CONSTRAINT chk_du_lx CHECK ((du_luotxem >= 0)),
    CONSTRAINT chk_du_sl CHECK (((dv_soconlaitrongngay IS NULL) OR (dv_soconlaitrongngay >= 0)))
);


ALTER TABLE public.douong OWNER TO postgres;

--
-- Name: gia_dich_vu; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.gia_dich_vu (
    gdv_ma character varying(10) NOT NULL,
    gdv_thoidiem timestamp without time zone,
    gdv_gia numeric(15,2),
    dvks_ma character varying(10) NOT NULL,
    CONSTRAINT chk_gdv_gia CHECK (((gdv_gia IS NULL) OR (gdv_gia >= (0)::numeric)))
);


ALTER TABLE public.gia_dich_vu OWNER TO postgres;

--
-- Name: gia_dvkdl; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.gia_dvkdl (
    gdvkdl_thoidiem timestamp without time zone NOT NULL,
    gdvkdl_gia numeric(15,2),
    dtv_ma character varying(10) NOT NULL,
    dvkdl_ma character varying(10) NOT NULL,
    CONSTRAINT chk_gdvkdl_gia CHECK (((gdvkdl_gia IS NULL) OR (gdvkdl_gia >= (0)::numeric)))
);


ALTER TABLE public.gia_dvkdl OWNER TO postgres;

--
-- Name: gia_phong; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.gia_phong (
    gp_thoidiem date NOT NULL,
    gp_giathue numeric(15,2),
    phong_ma character varying(10) NOT NULL,
    kg_ma character varying(10) NOT NULL,
    gp_id integer NOT NULL,
    gp_ten_dot character varying(100),
    gp_ngaybatdau date,
    gp_ngayketthuc date,
    so_luong integer DEFAULT 1,
    CONSTRAINT chk_gia_phong CHECK (((gp_giathue IS NULL) OR (gp_giathue >= (0)::numeric)))
);


ALTER TABLE public.gia_phong OWNER TO postgres;

--
-- Name: gia_phong_gp_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.gia_phong_gp_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.gia_phong_gp_id_seq OWNER TO postgres;

--
-- Name: gia_phong_gp_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.gia_phong_gp_id_seq OWNED BY public.gia_phong.gp_id;


--
-- Name: gia_thue_sanh; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.gia_thue_sanh (
    kgs_thoidiem timestamp without time zone NOT NULL,
    kgs_giathue numeric(15,2),
    sanh_ma character varying(10) NOT NULL,
    kgs_ma character varying(10) NOT NULL,
    CONSTRAINT chk_gia_thue_sanh CHECK (((kgs_giathue IS NULL) OR (kgs_giathue >= (0)::numeric)))
);


ALTER TABLE public.gia_thue_sanh OWNER TO postgres;

--
-- Name: giabuffet; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.giabuffet (
    gbf_thoidiem timestamp without time zone NOT NULL,
    gbf_gia numeric(15,2),
    bf_ma character varying(10) NOT NULL,
    lvbf_ma character varying(10) NOT NULL,
    CONSTRAINT chk_gbf_gia CHECK (((gbf_gia IS NULL) OR (gbf_gia >= (0)::numeric)))
);


ALTER TABLE public.giabuffet OWNER TO postgres;

--
-- Name: giadouong; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.giadouong (
    gdu_thoidiem timestamp without time zone NOT NULL,
    gdu_gia numeric(15,2),
    du_ma character varying(10) NOT NULL,
    sizedu_ma character varying(10) NOT NULL,
    CONSTRAINT chk_gdu_gia CHECK (((gdu_gia IS NULL) OR (gdu_gia >= (0)::numeric)))
);


ALTER TABLE public.giadouong OWNER TO postgres;

--
-- Name: giamon; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.giamon (
    gm_thoidiem timestamp without time zone NOT NULL,
    gm_gia numeric(15,2),
    mon_ma character varying(10) NOT NULL,
    sizema_ma character varying(10) NOT NULL,
    CONSTRAINT chk_gm_gia CHECK (((gm_gia IS NULL) OR (gm_gia >= (0)::numeric)))
);


ALTER TABLE public.giamon OWNER TO postgres;

--
-- Name: giathamquan; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.giathamquan (
    gtq_ma character varying(10) NOT NULL,
    gtq_thoidiem timestamp without time zone,
    gtq_gia numeric(15,2),
    dtq_ma character varying(10) NOT NULL,
    dtv_ma character varying(10) NOT NULL,
    CONSTRAINT chk_gtq_gia CHECK (((gtq_gia IS NULL) OR (gtq_gia >= (0)::numeric)))
);


ALTER TABLE public.giathamquan OWNER TO postgres;

--
-- Name: hinhanhbuffet; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hinhanhbuffet (
    habf_ma character varying(10) NOT NULL,
    habf_link text,
    habf_mota text,
    habf_sothutu integer,
    bf_ma character varying(10) NOT NULL
);


ALTER TABLE public.hinhanhbuffet OWNER TO postgres;

--
-- Name: hinhanhdouong; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hinhanhdouong (
    hadu_ma character varying(10) NOT NULL,
    hadu_link text,
    hadu_mota text,
    hadu_anhchinh boolean,
    hadu_sothutu integer,
    du_ma character varying(10) NOT NULL
);


ALTER TABLE public.hinhanhdouong OWNER TO postgres;

--
-- Name: hinhanhdtq; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hinhanhdtq (
    hadtq_ma character varying(10) NOT NULL,
    hadtq_link text,
    hadtq_anhchinh boolean,
    hadtq_mota text,
    hadtq_sothutu integer,
    dtq_ma character varying(10) NOT NULL
);


ALTER TABLE public.hinhanhdtq OWNER TO postgres;

--
-- Name: hinhanhdvkdl; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hinhanhdvkdl (
    hadvkdl_ma character varying(10) NOT NULL,
    hadvkdl_link text,
    hadvkdl_anhchinh boolean,
    hadvkdl_mota text,
    hadvkdl_sothutu integer,
    dvkdl_ma character varying(10) NOT NULL
);


ALTER TABLE public.hinhanhdvkdl OWNER TO postgres;

--
-- Name: hinhanhkdl; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hinhanhkdl (
    hakdl_ma character varying(10) NOT NULL,
    hakdl_link text,
    hakdl_anhchinh boolean,
    hakdl_mota text,
    hakdl_sothutu integer,
    kdl_ma character varying(10) NOT NULL
);


ALTER TABLE public.hinhanhkdl OWNER TO postgres;

--
-- Name: hinhanhkhachsan; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hinhanhkhachsan (
    haks_ma character varying(10) NOT NULL,
    haks_link text,
    haks_anhchinh boolean,
    haks_mota text,
    haks_sothutu integer,
    ks_ma character varying(10) NOT NULL
);


ALTER TABLE public.hinhanhkhachsan OWNER TO postgres;

--
-- Name: hinhanhmon; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hinhanhmon (
    hamon_ma character varying(10) NOT NULL,
    hamon_link text,
    hamon_mota text,
    hamon_anhchinh boolean,
    hamon_sothutu integer,
    mon_ma character varying(10) NOT NULL
);


ALTER TABLE public.hinhanhmon OWNER TO postgres;

--
-- Name: hinhanhnhahang; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hinhanhnhahang (
    hanh_ma character varying(10) NOT NULL,
    hanh_link text,
    hanh_anhchinh boolean,
    hanh_mota text,
    hanh_sothutu integer,
    nh_ma character varying(10) NOT NULL
);


ALTER TABLE public.hinhanhnhahang OWNER TO postgres;

--
-- Name: hinhanhphong; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hinhanhphong (
    haphong_ma character varying(10) NOT NULL,
    haphong_link text,
    haphong_anhchinh boolean,
    haphong_mota text,
    phong_ma character varying(10) NOT NULL
);


ALTER TABLE public.hinhanhphong OWNER TO postgres;

--
-- Name: hoadondichvukdl; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hoadondichvukdl (
    hd_dv_kdl_soluong integer,
    hd_dv_kdl_ghichu text,
    hd_dv_kdl_thanhtien numeric(15,2),
    hd_kdl_ma character varying(10) NOT NULL,
    dvkdl_ma character varying(10) NOT NULL,
    dtv_ma character varying(10) NOT NULL,
    CONSTRAINT hoadondichvukdl_hd_dv_kdl_soluong_check CHECK ((hd_dv_kdl_soluong > 0))
);


ALTER TABLE public.hoadondichvukdl OWNER TO postgres;

--
-- Name: hoadonkhachsan; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hoadonkhachsan (
    hdks_ma character varying(10) NOT NULL,
    hdks_thoidiemlaphd timestamp without time zone,
    hdks_ghichu text,
    hdks_tongtiendichvu numeric(15,2),
    hdks_tongtienchieckhau numeric(15,2),
    hdks_tongtienphuphi numeric(15,2),
    hdks_tongtiengiamgiasan numeric(15,2),
    hdks_tongtiengiamgiaks numeric(15,2),
    hdks_tongtienthanhtoan numeric(15,2),
    ks_ma character varying(10) NOT NULL,
    pttt_ma character varying(10) NOT NULL,
    lt_ma character varying(10),
    mgg_san_ma character varying(10),
    mgg_ks_ma character varying(10)
);


ALTER TABLE public.hoadonkhachsan OWNER TO postgres;

--
-- Name: hoadonkhudulich; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hoadonkhudulich (
    hd_kdl_ma character varying(10) NOT NULL,
    hd_kdl_thoidiemlap timestamp without time zone,
    hd_kdl_ghichu text,
    hd_kdl_tongtiendichvu numeric(15,2),
    hd_kdl_tongtienchieckhau numeric(15,2),
    hd_kdl_tongtienphuphi numeric(15,2),
    hd_kdl_tongtiengiamkdl numeric(15,2),
    hd_kdl_tongtiengiamsan numeric(15,2),
    hd_kdl_tongtienthanhtoan numeric(15,2),
    kdl_ma character varying(10) NOT NULL,
    pttt_ma character varying(10) NOT NULL,
    lt_ma character varying(10),
    mgg_san_ma character varying(10),
    mgg_kdl_ma character varying(10)
);


ALTER TABLE public.hoadonkhudulich OWNER TO postgres;

--
-- Name: hoadonnhahang; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hoadonnhahang (
    hdnh_ma character varying(10) NOT NULL,
    hdnh_thoidiem timestamp without time zone,
    hdnh_ghichu text,
    hdnh_tongtiendichvu numeric(15,2),
    hdnh_tongtiengiamgianh numeric(15,2),
    hdnh_tongtiengiamgiasan numeric(15,2),
    hdnh_tongtientongthanhtoan numeric(15,2),
    hdnh_tongtienphuphi numeric(15,2),
    hdnh_tongtienchieckhau numeric(15,2),
    nh_ma character varying(10) NOT NULL,
    pttt_ma character varying(10) NOT NULL,
    lt_ma character varying(10),
    mgg_san_ma character varying(10),
    mgg_nh_ma character varying(10)
);


ALTER TABLE public.hoadonnhahang OWNER TO postgres;

--
-- Name: hoantien_kdl; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hoantien_kdl (
    ht_kdl_ma character varying(10) NOT NULL,
    ht_kdl_ten character varying(50) NOT NULL,
    ht_kdl_hinhanh text,
    ht_kdl_mota text,
    ht_kdl_thoidiemlap timestamp without time zone,
    ht_kdl_thoidiemhoantien timestamp without time zone,
    ht_kdl_sotienhoan numeric(15,2),
    ht_kdl_trangthaihoantien boolean,
    ycxlsc_kdl_ma character varying(10) NOT NULL
);


ALTER TABLE public.hoantien_kdl OWNER TO postgres;

--
-- Name: hoantien_ks; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hoantien_ks (
    htks_ma character varying(10) NOT NULL,
    htks_ten character varying(50) NOT NULL,
    htks_mota text,
    htks_hinhanh text,
    htks_thoidiemlap timestamp without time zone,
    htks_thoidiemhoantien timestamp without time zone,
    htks_sotienhoan numeric(15,2),
    htks_trangthaihoantien boolean,
    ycxlsc_ks_ma character varying(10) NOT NULL
);


ALTER TABLE public.hoantien_ks OWNER TO postgres;

--
-- Name: hoantien_nh; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hoantien_nh (
    htnh_ma character varying(10) NOT NULL,
    htnh_ten character varying(50) NOT NULL,
    htnh_hinhanh text,
    htnh_mota text,
    htnh_thoidiemlap timestamp without time zone,
    htnh_thoidiemhoantien timestamp without time zone,
    htnh_trangthaihoantien boolean,
    htnh_sotienhoan numeric(15,2),
    ycxlsc_nh_ma character varying(10) NOT NULL
);


ALTER TABLE public.hoantien_nh OWNER TO postgres;

--
-- Name: khachhang; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.khachhang (
    kh_ma character varying(10) NOT NULL,
    kh_ten character varying(50) NOT NULL,
    kh_sdt character varying(14),
    kh_gioitinh boolean,
    kh_ngaysinh date,
    kh_hashpass text NOT NULL,
    dc_ma character varying(10) NOT NULL,
    CONSTRAINT chk_kh_sdt CHECK (((kh_sdt IS NULL) OR ((kh_sdt)::text ~ '^[0-9+\-]{9,14}$'::text)))
);


ALTER TABLE public.khachhang OWNER TO postgres;

--
-- Name: khachhang_theodoi_khachsan; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.khachhang_theodoi_khachsan (
    kh_ma character varying(10) NOT NULL,
    ks_ma character varying(10) NOT NULL
);


ALTER TABLE public.khachhang_theodoi_khachsan OWNER TO postgres;

--
-- Name: khachhang_theodoi_khudulich; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.khachhang_theodoi_khudulich (
    kh_ma character varying(10) NOT NULL,
    kdl_ma character varying(10) NOT NULL
);


ALTER TABLE public.khachhang_theodoi_khudulich OWNER TO postgres;

--
-- Name: khachhang_theodoi_nhahang; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.khachhang_theodoi_nhahang (
    kh_ma character varying(10) NOT NULL,
    nh_ma character varying(10) NOT NULL
);


ALTER TABLE public.khachhang_theodoi_nhahang OWNER TO postgres;

--
-- Name: khachsan; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.khachsan (
    ks_ma character varying(10) NOT NULL,
    ks_ten character varying(50) NOT NULL,
    ks_sdt character varying(14),
    ks_ts_tang integer,
    ks_ts_phong integer,
    ks_danhgia numeric(3,2),
    ks_email character varying(100),
    ks_hashpass text NOT NULL,
    ks_theodoi integer DEFAULT 0,
    dc_ma character varying(10),
    CONSTRAINT chk_ks_dg CHECK (((ks_danhgia IS NULL) OR ((ks_danhgia >= (0)::numeric) AND (ks_danhgia <= (5)::numeric)))),
    CONSTRAINT chk_ks_email CHECK (((ks_email IS NULL) OR ((ks_email)::text ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'::text))),
    CONSTRAINT chk_ks_phong CHECK (((ks_ts_phong IS NULL) OR (ks_ts_phong >= 0))),
    CONSTRAINT chk_ks_sdt CHECK (((ks_sdt IS NULL) OR ((ks_sdt)::text ~ '^[0-9+\-]{9,14}$'::text))),
    CONSTRAINT chk_ks_tang CHECK (((ks_ts_tang IS NULL) OR (ks_ts_tang >= 0))),
    CONSTRAINT chk_ks_td CHECK ((ks_theodoi >= 0))
);


ALTER TABLE public.khachsan OWNER TO postgres;

--
-- Name: khu; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.khu (
    khu_ma character varying(10) NOT NULL,
    khu_ten character varying(50) NOT NULL,
    khu_mota text,
    ks_ma character varying(10) NOT NULL
);


ALTER TABLE public.khu OWNER TO postgres;

--
-- Name: khudichvu; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.khudichvu (
    kdv_ma character varying(10) NOT NULL,
    kdv_ten character varying(50) NOT NULL,
    kdv_mota text,
    kdl_ma character varying(10) NOT NULL
);


ALTER TABLE public.khudichvu OWNER TO postgres;

--
-- Name: khudulich; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.khudulich (
    kdl_ma character varying(10) NOT NULL,
    kdl_ten character varying(50) NOT NULL,
    kdl_sdt character varying(14),
    kdl_mota text,
    kdl_hinhanh text,
    kdl_email character varying(100),
    kdl_hashpass text NOT NULL,
    kdl_danhgia numeric(3,2),
    kdl_theodoi integer DEFAULT 0,
    dc_ma character varying(10) NOT NULL,
    CONSTRAINT chk_kdl_dg CHECK (((kdl_danhgia IS NULL) OR ((kdl_danhgia >= (0)::numeric) AND (kdl_danhgia <= (5)::numeric)))),
    CONSTRAINT chk_kdl_email CHECK (((kdl_email IS NULL) OR ((kdl_email)::text ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'::text))),
    CONSTRAINT chk_kdl_sdt CHECK (((kdl_sdt IS NULL) OR ((kdl_sdt)::text ~ '^[0-9+\-]{9,14}$'::text))),
    CONSTRAINT chk_kdl_td CHECK ((kdl_theodoi >= 0))
);


ALTER TABLE public.khudulich OWNER TO postgres;

--
-- Name: khudvkdl_co_dichvu; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.khudvkdl_co_dichvu (
    kdv_ma character varying(10) NOT NULL,
    dvkdl_ma character varying(10) NOT NULL
);


ALTER TABLE public.khudvkdl_co_dichvu OWNER TO postgres;

--
-- Name: lichtrinh; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.lichtrinh (
    lt_ma character varying(10) NOT NULL,
    lt_ten character varying(50) NOT NULL,
    lt_hinhanh text,
    lt_thoigianbatdau date,
    lt_thoigianketthuc date,
    lt_ghichu text,
    lt_tongtiendichvu numeric(15,2),
    lt_tongtienchieckhau numeric(15,2),
    lt_tongtienphuphi numeric(15,2),
    lt_tongtiengiamgiasan numeric(15,2),
    lt_tongtiengiamgiadichvu numeric(15,2),
    lt_tongtienthanhtoan numeric(15,2),
    kh_ma character varying(10) NOT NULL,
    CONSTRAINT chk_lt_tg CHECK (((lt_thoigianketthuc IS NULL) OR (lt_thoigianbatdau IS NULL) OR (lt_thoigianketthuc >= lt_thoigianbatdau)))
);


ALTER TABLE public.lichtrinh OWNER TO postgres;

--
-- Name: loaidichvuks; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.loaidichvuks (
    ldvks_ma character varying(10) CONSTRAINT loaidichvuks_ldvdl_ma_not_null NOT NULL,
    ldvks_ten character varying(50) CONSTRAINT loaidichvuks_ldvdl_ten_not_null NOT NULL,
    ldvks_mota text
);


ALTER TABLE public.loaidichvuks OWNER TO postgres;

--
-- Name: loaidiemthamquan; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.loaidiemthamquan (
    ldtq_ma character varying(10) NOT NULL,
    ldtq_ten character varying(50) NOT NULL,
    ldtq_mota text,
    ldtq_icon text
);


ALTER TABLE public.loaidiemthamquan OWNER TO postgres;

--
-- Name: loaidouong; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.loaidouong (
    ldu_ma character varying(10) NOT NULL,
    ldu_ten character varying(50) NOT NULL,
    ldu_mota text,
    ldu_icon text
);


ALTER TABLE public.loaidouong OWNER TO postgres;

--
-- Name: loaidv_kdl; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.loaidv_kdl (
    ldvkdl_ma character varying(10) NOT NULL,
    ldvkdl_ten character varying(50) NOT NULL,
    ldvkdl_mota text,
    ldvkdl_icon text
);


ALTER TABLE public.loaidv_kdl OWNER TO postgres;

--
-- Name: loaimon; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.loaimon (
    lm_ma character varying(10) NOT NULL,
    lm_ten character varying(50) NOT NULL,
    lm_mota text
);


ALTER TABLE public.loaimon OWNER TO postgres;

--
-- Name: loaiphong; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.loaiphong (
    lp_ma character varying(10) NOT NULL,
    lp_ten character varying(50) NOT NULL,
    lp_mota text
);


ALTER TABLE public.loaiphong OWNER TO postgres;

--
-- Name: loaivebuffet; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.loaivebuffet (
    lvbf_ma character varying(10) NOT NULL,
    lvbf_ten character varying(50) NOT NULL,
    lvbf_mota text
);


ALTER TABLE public.loaivebuffet OWNER TO postgres;

--
-- Name: magiamgiakhachsan; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.magiamgiakhachsan (
    mgg_ks_ma character varying(10) NOT NULL,
    mgg_ks_ten character varying(50) NOT NULL,
    mgg_ks_trangthai boolean,
    mgg_ks_hinhanh text,
    mgg_ks_mota text,
    mgg_ks_thoigianbatdau timestamp without time zone,
    mgg_ks_thoigianketthuc timestamp without time zone,
    mgg_ks_soluongbandau integer,
    mgg_ks_giatritoithieu numeric(15,2),
    mgg_ks_tiengiamtoidamoilan numeric(15,2),
    mgg_ks_phantram numeric(5,2),
    ks_ma character varying(10) NOT NULL,
    mgg_ks_soluongconlai integer,
    CONSTRAINT chk_mgg_ks_pct CHECK (((mgg_ks_phantram IS NULL) OR ((mgg_ks_phantram >= (0)::numeric) AND (mgg_ks_phantram <= (100)::numeric)))),
    CONSTRAINT chk_mgg_ks_sl CHECK (((mgg_ks_soluongbandau IS NULL) OR (mgg_ks_soluongbandau >= 0))),
    CONSTRAINT chk_mgg_ks_tg CHECK (((mgg_ks_thoigianketthuc IS NULL) OR (mgg_ks_thoigianbatdau IS NULL) OR (mgg_ks_thoigianketthuc >= mgg_ks_thoigianbatdau))),
    CONSTRAINT magiamgiakhachsan_mgg_ks_soluongbandau_check CHECK ((mgg_ks_soluongbandau > 0))
);


ALTER TABLE public.magiamgiakhachsan OWNER TO postgres;

--
-- Name: magiamgiakhudulich; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.magiamgiakhudulich (
    mgg_kdl_ma character varying(10) NOT NULL,
    mgg_kdl_ten character varying(50) NOT NULL,
    mgg_kdl_trangthai boolean,
    mgg_kdl_hinhanh text,
    mgg_kdl_mota text,
    mgg_kdl_thoigianbatdau timestamp without time zone,
    mgg_kdl_thoigianketthuc timestamp without time zone,
    mgg_kdl_soluongconlai integer,
    mgg_kdl_tongthoigian numeric(10,2),
    mgg_kdl_sotiengiamtoidamoilan numeric(15,2),
    mgg_kdl_phantram numeric(5,2),
    kdl_ma character varying(10) NOT NULL,
    CONSTRAINT chk_mgg_kdl_pct CHECK (((mgg_kdl_phantram IS NULL) OR ((mgg_kdl_phantram >= (0)::numeric) AND (mgg_kdl_phantram <= (100)::numeric)))),
    CONSTRAINT chk_mgg_kdl_sl CHECK (((mgg_kdl_soluongconlai IS NULL) OR (mgg_kdl_soluongconlai >= 0))),
    CONSTRAINT chk_mgg_kdl_tg CHECK (((mgg_kdl_thoigianketthuc IS NULL) OR (mgg_kdl_thoigianbatdau IS NULL) OR (mgg_kdl_thoigianketthuc >= mgg_kdl_thoigianbatdau)))
);


ALTER TABLE public.magiamgiakhudulich OWNER TO postgres;

--
-- Name: magiamgianhahang; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.magiamgianhahang (
    mgg_nh_ma character varying(10) NOT NULL,
    mgg_nh_ten character varying(50) NOT NULL,
    mgg_nh_trangthai boolean,
    mgg_nh_mota text,
    mgg_nh_thoidiembatdau timestamp without time zone,
    mgg_nh_thoidiemketthuc timestamp without time zone,
    mgg_nh_soluongconlai integer,
    mgg_nh_giatritoithieucuadon numeric(15,2),
    mgg_nh_phantram numeric(5,2),
    mgg_nh_sotiengiamtoidamoilan numeric(15,2),
    mgg_nh_hinhanh text,
    nh_ma character varying(10) NOT NULL,
    CONSTRAINT chk_mgg_nh_pct CHECK (((mgg_nh_phantram IS NULL) OR ((mgg_nh_phantram >= (0)::numeric) AND (mgg_nh_phantram <= (100)::numeric)))),
    CONSTRAINT chk_mgg_nh_sl CHECK (((mgg_nh_soluongconlai IS NULL) OR (mgg_nh_soluongconlai >= 0))),
    CONSTRAINT chk_mgg_nh_tg CHECK (((mgg_nh_thoidiemketthuc IS NULL) OR (mgg_nh_thoidiembatdau IS NULL) OR (mgg_nh_thoidiemketthuc >= mgg_nh_thoidiembatdau)))
);


ALTER TABLE public.magiamgianhahang OWNER TO postgres;

--
-- Name: magiamgiasan; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.magiamgiasan (
    mgg_san_ma character varying(10) NOT NULL,
    mgg_san_ten character varying(50) NOT NULL,
    mgg_san_mota text,
    mgg_san_hinhanh text,
    mgg_san_trangthai boolean,
    mgg_san_thoidiembatdau timestamp without time zone,
    mgg_san_thoidiemketthuc timestamp without time zone,
    mgg_san_giatridontoithieu numeric(15,2),
    mgg_san_soluongconlai integer,
    mgg_san_phantramgiam numeric(5,2),
    stmdtl_ma character varying(10) NOT NULL,
    mgg_san_soluongbandau integer,
    mgg_san_sotiengiamtoidamoilan numeric(15,2),
    CONSTRAINT chk_mgg_san_pct CHECK (((mgg_san_phantramgiam IS NULL) OR ((mgg_san_phantramgiam >= (0)::numeric) AND (mgg_san_phantramgiam <= (100)::numeric)))),
    CONSTRAINT chk_mgg_san_sl CHECK (((mgg_san_soluongconlai IS NULL) OR (mgg_san_soluongconlai >= 0))),
    CONSTRAINT chk_mgg_san_tg CHECK (((mgg_san_thoidiemketthuc IS NULL) OR (mgg_san_thoidiembatdau IS NULL) OR (mgg_san_thoidiemketthuc >= mgg_san_thoidiembatdau))),
    CONSTRAINT magiamgiasan_mgg_san_soluongbandau_check CHECK ((mgg_san_soluongbandau > 0))
);


ALTER TABLE public.magiamgiasan OWNER TO postgres;

--
-- Name: minhchungsuco_kdl; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.minhchungsuco_kdl (
    mcsc_kdl_ma character varying(10) NOT NULL,
    mcsc_kdl_ten character varying(50) NOT NULL,
    mcsc_kdl_hinhanh text,
    mcsc_kdl_mota text,
    mcsc_kdl_thoidiem timestamp without time zone,
    ycxlsc_kdl_ma character varying(10) NOT NULL
);


ALTER TABLE public.minhchungsuco_kdl OWNER TO postgres;

--
-- Name: minhchungsuco_ks; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.minhchungsuco_ks (
    mcsc_ks_ma character varying(10) NOT NULL,
    mcsc_ks_ten character varying(50) NOT NULL,
    mcsc_ks_hinhanh text,
    mcsc_ks_mota text,
    mcsc_ks_thoidiem timestamp without time zone,
    ycxlsc_ks_ma character varying(10) NOT NULL
);


ALTER TABLE public.minhchungsuco_ks OWNER TO postgres;

--
-- Name: minhchungsuco_nh; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.minhchungsuco_nh (
    mcsc_nh_ma character varying(10) NOT NULL,
    mcsc_nh_ten character varying(50) NOT NULL,
    mcsc_nh_mota text,
    mcsc_nh_hinhanh text,
    mcsc_nh_thoidiem timestamp without time zone,
    ycxlsc_nh_ma character varying(10) NOT NULL
);


ALTER TABLE public.minhchungsuco_nh OWNER TO postgres;

--
-- Name: mon; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.mon (
    mon_ma character varying(10) NOT NULL,
    mon_ten character varying(50) NOT NULL,
    mon_hinhanh text,
    mon_mota text,
    mon_danhgia integer,
    mon_luotthich integer DEFAULT 0,
    mon_luotmua integer DEFAULT 0,
    mon_chay boolean,
    mon_soluongtoidatrongngay integer,
    dmm_ma character varying(10) NOT NULL,
    lm_ma character varying(10) NOT NULL,
    ndv_ma character varying(10) NOT NULL,
    CONSTRAINT chk_mon_dg CHECK (((mon_danhgia IS NULL) OR ((mon_danhgia >= 1) AND (mon_danhgia <= 5)))),
    CONSTRAINT chk_mon_lm CHECK ((mon_luotmua >= 0)),
    CONSTRAINT chk_mon_lt CHECK ((mon_luotthich >= 0)),
    CONSTRAINT chk_mon_sl CHECK (((mon_soluongtoidatrongngay IS NULL) OR (mon_soluongtoidatrongngay >= 0)))
);


ALTER TABLE public.mon OWNER TO postgres;

--
-- Name: nganhang; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.nganhang (
    nhg_ma character varying(10) NOT NULL,
    nhg_ten character varying(50) NOT NULL,
    nhg_logo text
);


ALTER TABLE public.nganhang OWNER TO postgres;

--
-- Name: nganhdichvu; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.nganhdichvu (
    ndv_ma character varying(10) NOT NULL,
    ndv_ten character varying(50) NOT NULL,
    ndv_mota text,
    ndv_icon text,
    ndv_cha character varying(10)
);


ALTER TABLE public.nganhdichvu OWNER TO postgres;

--
-- Name: nhahang; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.nhahang (
    nh_ma character varying(10) NOT NULL,
    nh_ten character varying(50) NOT NULL,
    nh_sdt character varying(14),
    nh_motta text,
    nh_hinhanh text,
    nh_email character varying(100),
    nh_danhgia numeric(3,2),
    nh_hashpass text NOT NULL,
    nh_theodoi integer DEFAULT 0,
    dc_ma character varying(10) NOT NULL,
    CONSTRAINT chk_nh_dg CHECK (((nh_danhgia IS NULL) OR ((nh_danhgia >= (0)::numeric) AND (nh_danhgia <= (5)::numeric)))),
    CONSTRAINT chk_nh_email CHECK (((nh_email IS NULL) OR ((nh_email)::text ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'::text))),
    CONSTRAINT chk_nh_sdt CHECK (((nh_sdt IS NULL) OR ((nh_sdt)::text ~ '^[0-9+\-]{9,14}$'::text))),
    CONSTRAINT chk_nh_td CHECK ((nh_theodoi >= 0))
);


ALTER TABLE public.nhahang OWNER TO postgres;

--
-- Name: phichieckhausan; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.phichieckhausan (
    pcks_thoidiem timestamp without time zone NOT NULL,
    pcks_phantram numeric(5,2),
    ndv_ma character varying(10) NOT NULL,
    stmdtl_ma character varying(10) NOT NULL,
    CONSTRAINT chk_pcks_pct CHECK (((pcks_phantram IS NULL) OR ((pcks_phantram >= (0)::numeric) AND (pcks_phantram <= (100)::numeric))))
);


ALTER TABLE public.phichieckhausan OWNER TO postgres;

--
-- Name: phong; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.phong (
    phong_ma character varying(10) NOT NULL,
    phong_ten character varying(50) NOT NULL,
    phong_succhua integer,
    phong_luotthich integer DEFAULT 0,
    phong_danhgia integer,
    phong_luotxem integer DEFAULT 0,
    phong_luotmua integer DEFAULT 0,
    tang_stt character varying(10),
    dmp_ma character varying(10),
    lp_ma character varying(10),
    ndv_ma character varying(10) NOT NULL,
    is_dai_dien boolean DEFAULT false,
    nhom_phong_ma character varying(50),
    CONSTRAINT chk_phong_dg CHECK (((phong_danhgia IS NULL) OR ((phong_danhgia >= 1) AND (phong_danhgia <= 5)))),
    CONSTRAINT chk_phong_lm CHECK ((phong_luotmua >= 0)),
    CONSTRAINT chk_phong_lt CHECK ((phong_luotthich >= 0)),
    CONSTRAINT chk_phong_lx CHECK ((phong_luotxem >= 0)),
    CONSTRAINT chk_phong_sc CHECK (((phong_succhua IS NULL) OR (phong_succhua >= 0)))
);


ALTER TABLE public.phong OWNER TO postgres;

--
-- Name: phong_khung_gio; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.phong_khung_gio (
    kg_ma character varying(10) NOT NULL,
    kg_ten character varying(50) NOT NULL,
    kg_checkin time without time zone,
    kg_checkout time without time zone,
    ks_ma character varying(10)
);


ALTER TABLE public.phong_khung_gio OWNER TO postgres;

--
-- Name: phuongthucthanhtoan; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.phuongthucthanhtoan (
    pttt_ma character varying(10) NOT NULL,
    pttt_ten character varying(50) NOT NULL
);


ALTER TABLE public.phuongthucthanhtoan OWNER TO postgres;

--
-- Name: phuphi_hdkdl; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.phuphi_hdkdl (
    pphdkdl_ma character varying(10) NOT NULL,
    pphdkdl_ten character varying(50) NOT NULL,
    pphdkdl_mota text,
    pphdkdl_sotien numeric(15,2),
    hd_kdl_ma character varying(10) NOT NULL
);


ALTER TABLE public.phuphi_hdkdl OWNER TO postgres;

--
-- Name: phuphi_hdks; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.phuphi_hdks (
    pphdks_ma character varying(10) NOT NULL,
    pphdks_ten character varying(50) NOT NULL,
    pphdks_mota text,
    pphdks_thoigian numeric(10,2),
    hdks_ma character varying(10) NOT NULL
);


ALTER TABLE public.phuphi_hdks OWNER TO postgres;

--
-- Name: phuphihoadonnhahang; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.phuphihoadonnhahang (
    pphdnh_ma character varying(10) NOT NULL,
    pphdnh_ten character varying(50) NOT NULL,
    pphdnh_mota text,
    pphdnh_sotien numeric(15,2),
    hdnh_ma character varying(10) NOT NULL
);


ALTER TABLE public.phuphihoadonnhahang OWNER TO postgres;

--
-- Name: phuphihuydonkdl; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.phuphihuydonkdl (
    pphd_kdl_ma character varying(10) NOT NULL,
    pphd_kdl_ten character varying(50) NOT NULL,
    pphd_kdl_mota text,
    pphd_kdl_thoigian timestamp without time zone,
    pphd_kdl_phantram numeric(5,2),
    pphd_kdl_thoigiandoi time without time zone,
    kdl_ma character varying(10) NOT NULL,
    CONSTRAINT chk_pphd_kdl_pct CHECK (((pphd_kdl_phantram IS NULL) OR ((pphd_kdl_phantram >= (0)::numeric) AND (pphd_kdl_phantram <= (100)::numeric))))
);


ALTER TABLE public.phuphihuydonkdl OWNER TO postgres;

--
-- Name: phuphihuydonks; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.phuphihuydonks (
    pphd_ks_ma character varying(10) NOT NULL,
    pphd_ks_ten character varying(50) NOT NULL,
    pphd_ks_thoigian time without time zone,
    pphd_ks_mota text,
    pphd_ks_phantram numeric(5,2),
    pphd_ks_thoigiandoi time without time zone,
    ks_ma character varying(10) NOT NULL,
    CONSTRAINT chk_pphd_ks_pct CHECK (((pphd_ks_phantram IS NULL) OR ((pphd_ks_phantram >= (0)::numeric) AND (pphd_ks_phantram <= (100)::numeric))))
);


ALTER TABLE public.phuphihuydonks OWNER TO postgres;

--
-- Name: phuphihuydonnhahang; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.phuphihuydonnhahang (
    pphd_nh_ma character varying(10) NOT NULL,
    pphd_nh_ten character varying(50) NOT NULL,
    pphd_nh_mota text,
    pphd_nh_thoigian time without time zone,
    pphd_nh_phantram numeric(5,2),
    pphd_nh_thoigiandoi time without time zone,
    nh_ma character varying(10) NOT NULL,
    CONSTRAINT chk_pphd_nh_pct CHECK (((pphd_nh_phantram IS NULL) OR ((pphd_nh_phantram >= (0)::numeric) AND (pphd_nh_phantram <= (100)::numeric))))
);


ALTER TABLE public.phuphihuydonnhahang OWNER TO postgres;

--
-- Name: sanh; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sanh (
    sanh_ma character varying(10) NOT NULL,
    sanh_ten character varying(50) NOT NULL,
    sanh_mota text,
    sanh_succhua integer,
    sanh_soluotthue integer DEFAULT 0,
    sanh_luotthich integer DEFAULT 0,
    sanh_luotxem integer DEFAULT 0,
    tang_stt character varying(10) NOT NULL,
    ndv_ma character varying(10) NOT NULL,
    CONSTRAINT chk_sanh_lt CHECK ((sanh_luotthich >= 0)),
    CONSTRAINT chk_sanh_lx CHECK ((sanh_luotxem >= 0)),
    CONSTRAINT chk_sanh_sc CHECK (((sanh_succhua IS NULL) OR (sanh_succhua >= 0))),
    CONSTRAINT chk_sanh_sl CHECK ((sanh_soluotthue >= 0))
);


ALTER TABLE public.sanh OWNER TO postgres;

--
-- Name: sanh_hinhanh; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sanh_hinhanh (
    sha_ma character varying(10) NOT NULL,
    sha_link text,
    sha_anhchinh boolean,
    sha_mota text,
    sha_sothutu integer,
    sanh_ma character varying(10) NOT NULL
);


ALTER TABLE public.sanh_hinhanh OWNER TO postgres;

--
-- Name: sanh_khung_gio; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sanh_khung_gio (
    kgs_ma character varying(10) NOT NULL,
    kgs_ten character varying(50) NOT NULL,
    kgs_checkin time without time zone,
    kgs_checkout time without time zone,
    kgs_soluotthue integer DEFAULT 0,
    CONSTRAINT chk_kgs_sl CHECK ((kgs_soluotthue >= 0))
);


ALTER TABLE public.sanh_khung_gio OWNER TO postgres;

--
-- Name: santhuongmaidientudulich; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.santhuongmaidientudulich (
    stmdtl_ma character varying(10) NOT NULL,
    stmdtl_ten character varying(50) NOT NULL,
    stmdtl_sdt character varying(14),
    stmdtl_email character varying(100),
    stmdtl_hashpass text NOT NULL,
    CONSTRAINT chk_san_email CHECK (((stmdtl_email IS NULL) OR ((stmdtl_email)::text ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'::text))),
    CONSTRAINT chk_san_sdt CHECK (((stmdtl_sdt IS NULL) OR ((stmdtl_sdt)::text ~ '^[0-9+\-]{9,14}$'::text)))
);


ALTER TABLE public.santhuongmaidientudulich OWNER TO postgres;

--
-- Name: sizedouong; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sizedouong (
    sizedu_ma character varying(10) NOT NULL,
    sizedu_dinhluong integer,
    CONSTRAINT chk_sizedu_dl CHECK (((sizedu_dinhluong IS NULL) OR (sizedu_dinhluong > 0)))
);


ALTER TABLE public.sizedouong OWNER TO postgres;

--
-- Name: sizemonan; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sizemonan (
    sizema_ma character varying(10) NOT NULL,
    sizema_dinhluong integer,
    sizema_mota text,
    CONSTRAINT chk_sizema_dl CHECK (((sizema_dinhluong IS NULL) OR (sizema_dinhluong > 0)))
);


ALTER TABLE public.sizemonan OWNER TO postgres;

--
-- Name: tang; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tang (
    tang_stt character varying(10) NOT NULL,
    tang_ten character varying(50) NOT NULL,
    khu_ma character varying(10) NOT NULL,
    thu_tu integer DEFAULT 0
);


ALTER TABLE public.tang OWNER TO postgres;

--
-- Name: thongbao_kdl; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.thongbao_kdl (
    tbkdl_ma character varying(10) NOT NULL,
    tbkdl_ten character varying(50) NOT NULL,
    tbkdl_thoidiem timestamp without time zone,
    tbkdl_noidung text,
    tbkdl_daxem boolean DEFAULT false,
    tbkdl_hinhanh text,
    kdl_ma character varying(10) NOT NULL
);


ALTER TABLE public.thongbao_kdl OWNER TO postgres;

--
-- Name: thongbao_ks; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.thongbao_ks (
    tbks_ma character varying(10) NOT NULL,
    tbks_ten character varying(50) NOT NULL,
    tbks_noidung text,
    tbks_daxem boolean DEFAULT false,
    tbks_thoidiem timestamp without time zone,
    tbks_hinhanh text,
    ks_ma character varying(10) NOT NULL
);


ALTER TABLE public.thongbao_ks OWNER TO postgres;

--
-- Name: thongbao_nh; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.thongbao_nh (
    tbnh_ma character varying(10) NOT NULL,
    tbnh_ten character varying(50) NOT NULL,
    tbnh_noidung text,
    tbnh_hinhanh text,
    tbnh_daxem boolean DEFAULT false,
    tbnh_thoidiem timestamp without time zone,
    nh_ma character varying(10) NOT NULL
);


ALTER TABLE public.thongbao_nh OWNER TO postgres;

--
-- Name: thongtinnhantien_khachhang; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.thongtinnhantien_khachhang (
    kh_ma character varying(10) NOT NULL,
    nhg_ma character varying(10) NOT NULL,
    ttnt_kh_sotaikhoan character varying(15) NOT NULL,
    CONSTRAINT chk_ttnt_kh_stk CHECK (((ttnt_kh_sotaikhoan)::text ~ '^[0-9]{6,15}$'::text))
);


ALTER TABLE public.thongtinnhantien_khachhang OWNER TO postgres;

--
-- Name: thongtinnhantien_khachsan; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.thongtinnhantien_khachsan (
    ks_ma character varying(10) NOT NULL,
    nhg_ma character varying(10) NOT NULL,
    ttnt_ks_sotaikhoan character varying(15) NOT NULL,
    CONSTRAINT chk_ttnt_ks_stk CHECK (((ttnt_ks_sotaikhoan)::text ~ '^[0-9]{6,15}$'::text))
);


ALTER TABLE public.thongtinnhantien_khachsan OWNER TO postgres;

--
-- Name: thongtinnhantien_khudulich; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.thongtinnhantien_khudulich (
    kdl_ma character varying(10) NOT NULL,
    nhg_ma character varying(10) NOT NULL,
    ttnt_kdl_ma_sotaikhoan character varying(15) NOT NULL,
    CONSTRAINT chk_ttnt_kdl_stk CHECK (((ttnt_kdl_ma_sotaikhoan)::text ~ '^[0-9]{6,15}$'::text))
);


ALTER TABLE public.thongtinnhantien_khudulich OWNER TO postgres;

--
-- Name: thongtinnhantien_nhahang; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.thongtinnhantien_nhahang (
    nh_ma character varying(10) NOT NULL,
    nhg_ma character varying(10) NOT NULL,
    ttnt_nh_sotaikhoan character varying(15) NOT NULL,
    CONSTRAINT chk_ttnt_nh_stk CHECK (((ttnt_nh_sotaikhoan)::text ~ '^[0-9]{6,15}$'::text))
);


ALTER TABLE public.thongtinnhantien_nhahang OWNER TO postgres;

--
-- Name: thongtinnhantien_stmdtdl; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.thongtinnhantien_stmdtdl (
    stmdtl_ma character varying(10) NOT NULL,
    nhg_ma character varying(10) NOT NULL,
    ttnt_stmdtl_sotaikhoan character varying(15) NOT NULL,
    CONSTRAINT chk_ttnt_stmdtl_stk CHECK (((ttnt_stmdtl_sotaikhoan)::text ~ '^[0-9]{6,15}$'::text))
);


ALTER TABLE public.thongtinnhantien_stmdtdl OWNER TO postgres;

--
-- Name: tien_nghi; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tien_nghi (
    tn_ma character varying(10) NOT NULL,
    tn_ten character varying(50) NOT NULL,
    tn_mota text,
    tn_danhgia integer,
    CONSTRAINT chk_tn_dg CHECK (((tn_danhgia IS NULL) OR ((tn_danhgia >= 1) AND (tn_danhgia <= 5))))
);


ALTER TABLE public.tien_nghi OWNER TO postgres;

--
-- Name: tiennghi_phong; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tiennghi_phong (
    tn_ma character varying(10) NOT NULL,
    phong_ma character varying(10) NOT NULL,
    pha_ma character varying(10) NOT NULL,
    pha_link text,
    pha_anhchinh boolean,
    pha_mota text,
    pha_sothutu integer,
    tn_sothutu integer DEFAULT 0
);


ALTER TABLE public.tiennghi_phong OWNER TO postgres;

--
-- Name: tiennghi_sanh; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tiennghi_sanh (
    tn_ma character varying(10) NOT NULL,
    sanh_ma character varying(10) NOT NULL,
    sha_ma character varying(10) NOT NULL,
    sha_link text,
    sha_anhchinh boolean,
    sha_mota text,
    sha_sothutu integer
);


ALTER TABLE public.tiennghi_sanh OWNER TO postgres;

--
-- Name: tinh; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tinh (
    th_ma character varying(10) NOT NULL,
    th_ten character varying(50) NOT NULL,
    th_gps text
);


ALTER TABLE public.tinh OWNER TO postgres;

--
-- Name: trang_thai_duyet_phong; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.trang_thai_duyet_phong (
    ttdp_ma character varying(10) NOT NULL,
    ttdp_ten character varying(50) NOT NULL
);


ALTER TABLE public.trang_thai_duyet_phong OWNER TO postgres;

--
-- Name: trang_thai_phong; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.trang_thai_phong (
    ttp_ma character varying(10) NOT NULL,
    ttp_ten character varying(50) NOT NULL
);


ALTER TABLE public.trang_thai_phong OWNER TO postgres;

--
-- Name: trangthaidon; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.trangthaidon (
    ttd_ma character varying(10) NOT NULL,
    ttd_ten character varying(50) NOT NULL,
    ttd_mota text
);


ALTER TABLE public.trangthaidon OWNER TO postgres;

--
-- Name: trangthailichtrinh; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.trangthailichtrinh (
    ttlt_ma character varying(10) NOT NULL,
    ttlt_ten character varying(50) NOT NULL,
    ttlt_mota text,
    ttlt_icon text
);


ALTER TABLE public.trangthailichtrinh OWNER TO postgres;

--
-- Name: trangthaisanh; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.trangthaisanh (
    tts_ma character varying(10) NOT NULL,
    tts_ten character varying(50) NOT NULL,
    tts_mota text
);


ALTER TABLE public.trangthaisanh OWNER TO postgres;

--
-- Name: xa; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.xa (
    xa_ma character varying(10) NOT NULL,
    xa_ten character varying(50) NOT NULL,
    xa_gps text,
    th_ma character varying(10) NOT NULL
);


ALTER TABLE public.xa OWNER TO postgres;

--
-- Name: yeucauxulysuco_kdl; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.yeucauxulysuco_kdl (
    ycxlsc_kdl_ma character varying(10) NOT NULL,
    ycxlsc_kdl_ten character varying(50) NOT NULL,
    ycxlsc_kdl_mota text,
    ycxlsc_kdl_thoidiemlap timestamp without time zone,
    ycxlsc_kdl_trangthaixuly boolean,
    ycxlsc_kdl_thoidiemxuly timestamp without time zone,
    hd_kdl_ma character varying(10) NOT NULL
);


ALTER TABLE public.yeucauxulysuco_kdl OWNER TO postgres;

--
-- Name: yeucauxulysuco_ks; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.yeucauxulysuco_ks (
    ycxlsc_ks_ma character varying(10) NOT NULL,
    ycxlsc_ks_ten character varying(50) NOT NULL,
    ycxlsc_ks_mota text,
    ycxlsc_ks_thoidiemlap timestamp without time zone,
    ycxlsc_ks_thoidiemxuly timestamp without time zone,
    ycxlsc_ks_trangthaixuly boolean,
    hdks_ma character varying(10) NOT NULL
);


ALTER TABLE public.yeucauxulysuco_ks OWNER TO postgres;

--
-- Name: yeucauxulysuco_nh; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.yeucauxulysuco_nh (
    ycxlsc_nh_ma character varying(10) NOT NULL,
    ycxlsc_nh_ten character varying(50) NOT NULL,
    ycxlsc_nh_mota text,
    ycxlsc_nh_thoidiemlap timestamp without time zone,
    ycxlsc_nh_trangthaixuly boolean,
    ycxlsc_nh_thoidiemxyly timestamp without time zone,
    hdnh_ma character varying(10) NOT NULL
);


ALTER TABLE public.yeucauxulysuco_nh OWNER TO postgres;

--
-- Name: chi_tiet_tt_duyet_phong id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chi_tiet_tt_duyet_phong ALTER COLUMN id SET DEFAULT nextval('public.chi_tiet_tt_duyet_phong_id_seq'::regclass);


--
-- Name: gia_phong gp_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.gia_phong ALTER COLUMN gp_id SET DEFAULT nextval('public.gia_phong_gp_id_seq'::regclass);


--
-- Name: bf_co_douong bf_co_douong_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bf_co_douong
    ADD CONSTRAINT bf_co_douong_pkey PRIMARY KEY (bf_ma, du_ma);


--
-- Name: bf_co_mon bf_co_mon_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bf_co_mon
    ADD CONSTRAINT bf_co_mon_pkey PRIMARY KEY (bf_ma, mon_ma);


--
-- Name: buffet buffet_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.buffet
    ADD CONSTRAINT buffet_pkey PRIMARY KEY (bf_ma);


--
-- Name: chi_tiet_tt_duyet_phong chi_tiet_tt_duyet_phong_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chi_tiet_tt_duyet_phong
    ADD CONSTRAINT chi_tiet_tt_duyet_phong_pkey PRIMARY KEY (id);


--
-- Name: chi_tiet_tt_phong chi_tiet_tt_phong_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chi_tiet_tt_phong
    ADD CONSTRAINT chi_tiet_tt_phong_pkey PRIMARY KEY (ttp_thoidiembd, ttp_thoidiemkt, phong_ma, ttp_ma, kg_ma);


--
-- Name: chitiethd_bf chitiethd_bf_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethd_bf
    ADD CONSTRAINT chitiethd_bf_pkey PRIMARY KEY (hdnh_ma, bf_ma, lvbf_ma);


--
-- Name: chitiethd_douong chitiethd_douong_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethd_douong
    ADD CONSTRAINT chitiethd_douong_pkey PRIMARY KEY (hdnh_ma, du_ma, sizedu_ma);


--
-- Name: chitiethd_dvks chitiethd_dvks_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethd_dvks
    ADD CONSTRAINT chitiethd_dvks_pkey PRIMARY KEY (hdks_ma, dvks_ma);


--
-- Name: chitiethd_mon chitiethd_mon_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethd_mon
    ADD CONSTRAINT chitiethd_mon_pkey PRIMARY KEY (hdnh_ma, mon_ma, sizema_ma);


--
-- Name: chitiethd_phong chitiethd_phong_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethd_phong
    ADD CONSTRAINT chitiethd_phong_pkey PRIMARY KEY (hdks_ma, phong_ma, kg_ma);


--
-- Name: chitiethd_sanh chitiethd_sanh_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethd_sanh
    ADD CONSTRAINT chitiethd_sanh_pkey PRIMARY KEY (hdks_ma, sanh_ma, kgs_ma);


--
-- Name: chitiethoadondiemthamquan chitiethoadondiemthamquan_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethoadondiemthamquan
    ADD CONSTRAINT chitiethoadondiemthamquan_pkey PRIMARY KEY (hd_kdl_ma, dtq_ma, dtv_ma);


--
-- Name: chitietkhomgg_khachsan chitietkhomgg_khachsan_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitietkhomgg_khachsan
    ADD CONSTRAINT chitietkhomgg_khachsan_pkey PRIMARY KEY (mgg_ks_ma, kh_ma);


--
-- Name: chitietkhomgg_khudulich chitietkhomgg_khudulich_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitietkhomgg_khudulich
    ADD CONSTRAINT chitietkhomgg_khudulich_pkey PRIMARY KEY (mgg_kdl_ma, kh_ma);


--
-- Name: chitietkhomgg_nhahang chitietkhomgg_nhahang_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitietkhomgg_nhahang
    ADD CONSTRAINT chitietkhomgg_nhahang_pkey PRIMARY KEY (mgg_nh_ma, kh_ma);


--
-- Name: chitietkhomgg_san chitietkhomgg_san_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitietkhomgg_san
    ADD CONSTRAINT chitietkhomgg_san_pkey PRIMARY KEY (mgg_san_ma, kh_ma);


--
-- Name: chitiettrangthai_hdkdl chitiettrangthai_hdkdl_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiettrangthai_hdkdl
    ADD CONSTRAINT chitiettrangthai_hdkdl_pkey PRIMARY KEY (cttt_hdkdl_thoidiem, hd_kdl_ma, ttd_ma);


--
-- Name: chitiettrangthai_hdks chitiettrangthai_hdks_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiettrangthai_hdks
    ADD CONSTRAINT chitiettrangthai_hdks_pkey PRIMARY KEY (cttt_hdks_thoidiem, hdks_ma, ttd_ma);


--
-- Name: chitiettrangthai_hdnh chitiettrangthai_hdnh_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiettrangthai_hdnh
    ADD CONSTRAINT chitiettrangthai_hdnh_pkey PRIMARY KEY (cttt_hdnh_thoidiem, hdnh_ma, ttd_ma);


--
-- Name: chitiettrangthailichtrinh chitiettrangthailichtrinh_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiettrangthailichtrinh
    ADD CONSTRAINT chitiettrangthailichtrinh_pkey PRIMARY KEY (ctttlt_thoidiem, lt_ma, ttlt_ma);


--
-- Name: chitiettrangthaisanh chitiettrangthaisanh_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiettrangthaisanh
    ADD CONSTRAINT chitiettrangthaisanh_pkey PRIMARY KEY (cttts_thoidiembd, cttts_thoidiemkt, kgs_ma, sanh_ma, tts_ma);


--
-- Name: danhgiabf danhgiabf_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhgiabf
    ADD CONSTRAINT danhgiabf_pkey PRIMARY KEY (dgbf_thoidiem, bf_ma, hdnh_ma);


--
-- Name: danhgiadichvuks danhgiadichvuks_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhgiadichvuks
    ADD CONSTRAINT danhgiadichvuks_pkey PRIMARY KEY (dgdv_ks_thoidiem, hdks_ma, dvks_ma);


--
-- Name: danhgiadiemthamquan danhgiadiemthamquan_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhgiadiemthamquan
    ADD CONSTRAINT danhgiadiemthamquan_pkey PRIMARY KEY (dgdtq_thoidiem, hd_kdl_ma, dtq_ma);


--
-- Name: danhgiadouong danhgiadouong_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhgiadouong
    ADD CONSTRAINT danhgiadouong_pkey PRIMARY KEY (dgdu_thoidiem, du_ma, hdnh_ma);


--
-- Name: danhgiakdl danhgiakdl_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhgiakdl
    ADD CONSTRAINT danhgiakdl_pkey PRIMARY KEY (dgdvkdl_thoidiem, dvkdl_ma, hd_kdl_ma);


--
-- Name: danhgiamon danhgiamon_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhgiamon
    ADD CONSTRAINT danhgiamon_pkey PRIMARY KEY (dsm_thoidiem, mon_ma, hdnh_ma);


--
-- Name: danhgiaphong danhgiaphong_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhgiaphong
    ADD CONSTRAINT danhgiaphong_pkey PRIMARY KEY (hdks_ma, phong_ma, dgp_thoidiem);


--
-- Name: danhgiasanh danhgiasanh_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhgiasanh
    ADD CONSTRAINT danhgiasanh_pkey PRIMARY KEY (dgs_thoidiem, sanh_ma, hdks_ma);


--
-- Name: danhmucdichvuks danhmucdichvuks_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhmucdichvuks
    ADD CONSTRAINT danhmucdichvuks_pkey PRIMARY KEY (dmdvks_ma);


--
-- Name: danhmucdiemthamquan danhmucdiemthamquan_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhmucdiemthamquan
    ADD CONSTRAINT danhmucdiemthamquan_pkey PRIMARY KEY (dmdtq_ma);


--
-- Name: danhmucdouong danhmucdouong_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhmucdouong
    ADD CONSTRAINT danhmucdouong_pkey PRIMARY KEY (dmdu_ma);


--
-- Name: danhmucdv_kdl danhmucdv_kdl_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhmucdv_kdl
    ADD CONSTRAINT danhmucdv_kdl_pkey PRIMARY KEY (dmdvkdl_ma);


--
-- Name: danhmucmon danhmucmon_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhmucmon
    ADD CONSTRAINT danhmucmon_pkey PRIMARY KEY (dmm_ma);


--
-- Name: danhmucphong danhmucphong_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhmucphong
    ADD CONSTRAINT danhmucphong_pkey PRIMARY KEY (dmp_ma);


--
-- Name: dia_chi dia_chi_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dia_chi
    ADD CONSTRAINT dia_chi_pkey PRIMARY KEY (dc_ma);


--
-- Name: dichvu_kdl dichvu_kdl_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dichvu_kdl
    ADD CONSTRAINT dichvu_kdl_pkey PRIMARY KEY (dvkdl_ma);


--
-- Name: dichvuks_hinhanh dichvuks_hinhanh_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dichvuks_hinhanh
    ADD CONSTRAINT dichvuks_hinhanh_pkey PRIMARY KEY (dvksha_ma);


--
-- Name: dichvuks dichvuks_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dichvuks
    ADD CONSTRAINT dichvuks_pkey PRIMARY KEY (dvks_ma);


--
-- Name: diem_tham_quan diem_tham_quan_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.diem_tham_quan
    ADD CONSTRAINT diem_tham_quan_pkey PRIMARY KEY (dtq_ma);


--
-- Name: dmp_hinhanh dmp_hinhanh_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dmp_hinhanh
    ADD CONSTRAINT dmp_hinhanh_pkey PRIMARY KEY (dmpha_ma);


--
-- Name: doi_tuong_ve doi_tuong_ve_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.doi_tuong_ve
    ADD CONSTRAINT doi_tuong_ve_pkey PRIMARY KEY (dtv_ma);


--
-- Name: douong douong_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.douong
    ADD CONSTRAINT douong_pkey PRIMARY KEY (du_ma);


--
-- Name: gia_dich_vu gia_dich_vu_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.gia_dich_vu
    ADD CONSTRAINT gia_dich_vu_pkey PRIMARY KEY (gdv_ma);


--
-- Name: gia_dvkdl gia_dvkdl_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.gia_dvkdl
    ADD CONSTRAINT gia_dvkdl_pkey PRIMARY KEY (gdvkdl_thoidiem, dvkdl_ma, dtv_ma);


--
-- Name: gia_phong gia_phong_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.gia_phong
    ADD CONSTRAINT gia_phong_pkey PRIMARY KEY (gp_id);


--
-- Name: gia_thue_sanh gia_thue_sanh_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.gia_thue_sanh
    ADD CONSTRAINT gia_thue_sanh_pkey PRIMARY KEY (kgs_thoidiem, sanh_ma, kgs_ma);


--
-- Name: giabuffet giabuffet_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.giabuffet
    ADD CONSTRAINT giabuffet_pkey PRIMARY KEY (gbf_thoidiem, bf_ma, lvbf_ma);


--
-- Name: giadouong giadouong_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.giadouong
    ADD CONSTRAINT giadouong_pkey PRIMARY KEY (gdu_thoidiem, du_ma, sizedu_ma);


--
-- Name: giamon giamon_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.giamon
    ADD CONSTRAINT giamon_pkey PRIMARY KEY (gm_thoidiem, mon_ma, sizema_ma);


--
-- Name: giathamquan giathamquan_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.giathamquan
    ADD CONSTRAINT giathamquan_pkey PRIMARY KEY (gtq_ma);


--
-- Name: hinhanhbuffet hinhanhbuffet_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hinhanhbuffet
    ADD CONSTRAINT hinhanhbuffet_pkey PRIMARY KEY (habf_ma);


--
-- Name: hinhanhdouong hinhanhdouong_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hinhanhdouong
    ADD CONSTRAINT hinhanhdouong_pkey PRIMARY KEY (hadu_ma);


--
-- Name: hinhanhdtq hinhanhdtq_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hinhanhdtq
    ADD CONSTRAINT hinhanhdtq_pkey PRIMARY KEY (hadtq_ma);


--
-- Name: hinhanhdvkdl hinhanhdvkdl_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hinhanhdvkdl
    ADD CONSTRAINT hinhanhdvkdl_pkey PRIMARY KEY (hadvkdl_ma);


--
-- Name: hinhanhkdl hinhanhkdl_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hinhanhkdl
    ADD CONSTRAINT hinhanhkdl_pkey PRIMARY KEY (hakdl_ma);


--
-- Name: hinhanhkhachsan hinhanhkhachsan_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hinhanhkhachsan
    ADD CONSTRAINT hinhanhkhachsan_pkey PRIMARY KEY (haks_ma);


--
-- Name: hinhanhmon hinhanhmon_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hinhanhmon
    ADD CONSTRAINT hinhanhmon_pkey PRIMARY KEY (hamon_ma);


--
-- Name: hinhanhnhahang hinhanhnhahang_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hinhanhnhahang
    ADD CONSTRAINT hinhanhnhahang_pkey PRIMARY KEY (hanh_ma);


--
-- Name: hinhanhphong hinhanhphong_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hinhanhphong
    ADD CONSTRAINT hinhanhphong_pkey PRIMARY KEY (haphong_ma);


--
-- Name: hoadondichvukdl hoadondichvukdl_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoadondichvukdl
    ADD CONSTRAINT hoadondichvukdl_pkey PRIMARY KEY (hd_kdl_ma, dvkdl_ma, dtv_ma);


--
-- Name: hoadonkhachsan hoadonkhachsan_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoadonkhachsan
    ADD CONSTRAINT hoadonkhachsan_pkey PRIMARY KEY (hdks_ma);


--
-- Name: hoadonkhudulich hoadonkhudulich_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoadonkhudulich
    ADD CONSTRAINT hoadonkhudulich_pkey PRIMARY KEY (hd_kdl_ma);


--
-- Name: hoadonnhahang hoadonnhahang_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoadonnhahang
    ADD CONSTRAINT hoadonnhahang_pkey PRIMARY KEY (hdnh_ma);


--
-- Name: hoantien_kdl hoantien_kdl_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoantien_kdl
    ADD CONSTRAINT hoantien_kdl_pkey PRIMARY KEY (ht_kdl_ma);


--
-- Name: hoantien_ks hoantien_ks_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoantien_ks
    ADD CONSTRAINT hoantien_ks_pkey PRIMARY KEY (htks_ma);


--
-- Name: hoantien_nh hoantien_nh_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoantien_nh
    ADD CONSTRAINT hoantien_nh_pkey PRIMARY KEY (htnh_ma);


--
-- Name: khachhang khachhang_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.khachhang
    ADD CONSTRAINT khachhang_pkey PRIMARY KEY (kh_ma);


--
-- Name: khachhang_theodoi_khachsan khachhang_theodoi_khachsan_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.khachhang_theodoi_khachsan
    ADD CONSTRAINT khachhang_theodoi_khachsan_pkey PRIMARY KEY (kh_ma, ks_ma);


--
-- Name: khachhang_theodoi_khudulich khachhang_theodoi_khudulich_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.khachhang_theodoi_khudulich
    ADD CONSTRAINT khachhang_theodoi_khudulich_pkey PRIMARY KEY (kh_ma, kdl_ma);


--
-- Name: khachhang_theodoi_nhahang khachhang_theodoi_nhahang_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.khachhang_theodoi_nhahang
    ADD CONSTRAINT khachhang_theodoi_nhahang_pkey PRIMARY KEY (kh_ma, nh_ma);


--
-- Name: khachsan khachsan_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.khachsan
    ADD CONSTRAINT khachsan_pkey PRIMARY KEY (ks_ma);


--
-- Name: khu khu_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.khu
    ADD CONSTRAINT khu_pkey PRIMARY KEY (khu_ma);


--
-- Name: khudichvu khudichvu_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.khudichvu
    ADD CONSTRAINT khudichvu_pkey PRIMARY KEY (kdv_ma);


--
-- Name: khudulich khudulich_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.khudulich
    ADD CONSTRAINT khudulich_pkey PRIMARY KEY (kdl_ma);


--
-- Name: khudvkdl_co_dichvu khudvkdl_co_dichvu_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.khudvkdl_co_dichvu
    ADD CONSTRAINT khudvkdl_co_dichvu_pkey PRIMARY KEY (kdv_ma, dvkdl_ma);


--
-- Name: lichtrinh lichtrinh_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lichtrinh
    ADD CONSTRAINT lichtrinh_pkey PRIMARY KEY (lt_ma);


--
-- Name: loaidichvuks loaidichvuks_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.loaidichvuks
    ADD CONSTRAINT loaidichvuks_pkey PRIMARY KEY (ldvks_ma);


--
-- Name: loaidiemthamquan loaidiemthamquan_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.loaidiemthamquan
    ADD CONSTRAINT loaidiemthamquan_pkey PRIMARY KEY (ldtq_ma);


--
-- Name: loaidouong loaidouong_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.loaidouong
    ADD CONSTRAINT loaidouong_pkey PRIMARY KEY (ldu_ma);


--
-- Name: loaidv_kdl loaidv_kdl_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.loaidv_kdl
    ADD CONSTRAINT loaidv_kdl_pkey PRIMARY KEY (ldvkdl_ma);


--
-- Name: loaimon loaimon_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.loaimon
    ADD CONSTRAINT loaimon_pkey PRIMARY KEY (lm_ma);


--
-- Name: loaiphong loaiphong_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.loaiphong
    ADD CONSTRAINT loaiphong_pkey PRIMARY KEY (lp_ma);


--
-- Name: loaivebuffet loaivebuffet_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.loaivebuffet
    ADD CONSTRAINT loaivebuffet_pkey PRIMARY KEY (lvbf_ma);


--
-- Name: magiamgiakhachsan magiamgiakhachsan_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.magiamgiakhachsan
    ADD CONSTRAINT magiamgiakhachsan_pkey PRIMARY KEY (mgg_ks_ma);


--
-- Name: magiamgiakhudulich magiamgiakhudulich_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.magiamgiakhudulich
    ADD CONSTRAINT magiamgiakhudulich_pkey PRIMARY KEY (mgg_kdl_ma);


--
-- Name: magiamgianhahang magiamgianhahang_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.magiamgianhahang
    ADD CONSTRAINT magiamgianhahang_pkey PRIMARY KEY (mgg_nh_ma);


--
-- Name: magiamgiasan magiamgiasan_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.magiamgiasan
    ADD CONSTRAINT magiamgiasan_pkey PRIMARY KEY (mgg_san_ma);


--
-- Name: minhchungsuco_kdl minhchungsuco_kdl_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.minhchungsuco_kdl
    ADD CONSTRAINT minhchungsuco_kdl_pkey PRIMARY KEY (mcsc_kdl_ma);


--
-- Name: minhchungsuco_ks minhchungsuco_ks_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.minhchungsuco_ks
    ADD CONSTRAINT minhchungsuco_ks_pkey PRIMARY KEY (mcsc_ks_ma);


--
-- Name: minhchungsuco_nh minhchungsuco_nh_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.minhchungsuco_nh
    ADD CONSTRAINT minhchungsuco_nh_pkey PRIMARY KEY (mcsc_nh_ma);


--
-- Name: mon mon_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.mon
    ADD CONSTRAINT mon_pkey PRIMARY KEY (mon_ma);


--
-- Name: nganhang nganhang_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.nganhang
    ADD CONSTRAINT nganhang_pkey PRIMARY KEY (nhg_ma);


--
-- Name: nganhdichvu nganhdichvu_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.nganhdichvu
    ADD CONSTRAINT nganhdichvu_pkey PRIMARY KEY (ndv_ma);


--
-- Name: nhahang nhahang_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.nhahang
    ADD CONSTRAINT nhahang_pkey PRIMARY KEY (nh_ma);


--
-- Name: phichieckhausan phichieckhausan_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.phichieckhausan
    ADD CONSTRAINT phichieckhausan_pkey PRIMARY KEY (pcks_thoidiem, ndv_ma, stmdtl_ma);


--
-- Name: phong_khung_gio phong_khung_gio_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.phong_khung_gio
    ADD CONSTRAINT phong_khung_gio_pkey PRIMARY KEY (kg_ma);


--
-- Name: phong phong_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.phong
    ADD CONSTRAINT phong_pkey PRIMARY KEY (phong_ma);


--
-- Name: phuongthucthanhtoan phuongthucthanhtoan_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.phuongthucthanhtoan
    ADD CONSTRAINT phuongthucthanhtoan_pkey PRIMARY KEY (pttt_ma);


--
-- Name: phuphi_hdkdl phuphi_hdkdl_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.phuphi_hdkdl
    ADD CONSTRAINT phuphi_hdkdl_pkey PRIMARY KEY (pphdkdl_ma);


--
-- Name: phuphi_hdks phuphi_hdks_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.phuphi_hdks
    ADD CONSTRAINT phuphi_hdks_pkey PRIMARY KEY (pphdks_ma);


--
-- Name: phuphihoadonnhahang phuphihoadonnhahang_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.phuphihoadonnhahang
    ADD CONSTRAINT phuphihoadonnhahang_pkey PRIMARY KEY (pphdnh_ma);


--
-- Name: phuphihuydonkdl phuphihuydonkdl_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.phuphihuydonkdl
    ADD CONSTRAINT phuphihuydonkdl_pkey PRIMARY KEY (pphd_kdl_ma);


--
-- Name: phuphihuydonks phuphihuydonks_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.phuphihuydonks
    ADD CONSTRAINT phuphihuydonks_pkey PRIMARY KEY (pphd_ks_ma);


--
-- Name: phuphihuydonnhahang phuphihuydonnhahang_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.phuphihuydonnhahang
    ADD CONSTRAINT phuphihuydonnhahang_pkey PRIMARY KEY (pphd_nh_ma);


--
-- Name: sanh_hinhanh sanh_hinhanh_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sanh_hinhanh
    ADD CONSTRAINT sanh_hinhanh_pkey PRIMARY KEY (sha_ma);


--
-- Name: sanh_khung_gio sanh_khung_gio_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sanh_khung_gio
    ADD CONSTRAINT sanh_khung_gio_pkey PRIMARY KEY (kgs_ma);


--
-- Name: sanh sanh_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sanh
    ADD CONSTRAINT sanh_pkey PRIMARY KEY (sanh_ma);


--
-- Name: santhuongmaidientudulich santhuongmaidientudulich_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.santhuongmaidientudulich
    ADD CONSTRAINT santhuongmaidientudulich_pkey PRIMARY KEY (stmdtl_ma);


--
-- Name: sizedouong sizedouong_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sizedouong
    ADD CONSTRAINT sizedouong_pkey PRIMARY KEY (sizedu_ma);


--
-- Name: sizemonan sizemonan_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sizemonan
    ADD CONSTRAINT sizemonan_pkey PRIMARY KEY (sizema_ma);


--
-- Name: tang tang_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tang
    ADD CONSTRAINT tang_pkey PRIMARY KEY (tang_stt);


--
-- Name: thongbao_kdl thongbao_kdl_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.thongbao_kdl
    ADD CONSTRAINT thongbao_kdl_pkey PRIMARY KEY (tbkdl_ma);


--
-- Name: thongbao_ks thongbao_ks_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.thongbao_ks
    ADD CONSTRAINT thongbao_ks_pkey PRIMARY KEY (tbks_ma);


--
-- Name: thongbao_nh thongbao_nh_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.thongbao_nh
    ADD CONSTRAINT thongbao_nh_pkey PRIMARY KEY (tbnh_ma);


--
-- Name: thongtinnhantien_khachhang thongtinnhantien_khachhang_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.thongtinnhantien_khachhang
    ADD CONSTRAINT thongtinnhantien_khachhang_pkey PRIMARY KEY (kh_ma, nhg_ma);


--
-- Name: thongtinnhantien_khachsan thongtinnhantien_khachsan_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.thongtinnhantien_khachsan
    ADD CONSTRAINT thongtinnhantien_khachsan_pkey PRIMARY KEY (ks_ma, nhg_ma);


--
-- Name: thongtinnhantien_khudulich thongtinnhantien_khudulich_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.thongtinnhantien_khudulich
    ADD CONSTRAINT thongtinnhantien_khudulich_pkey PRIMARY KEY (kdl_ma, nhg_ma);


--
-- Name: thongtinnhantien_nhahang thongtinnhantien_nhahang_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.thongtinnhantien_nhahang
    ADD CONSTRAINT thongtinnhantien_nhahang_pkey PRIMARY KEY (nh_ma, nhg_ma);


--
-- Name: thongtinnhantien_stmdtdl thongtinnhantien_stmdtdl_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.thongtinnhantien_stmdtdl
    ADD CONSTRAINT thongtinnhantien_stmdtdl_pkey PRIMARY KEY (stmdtl_ma, nhg_ma);


--
-- Name: tien_nghi tien_nghi_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tien_nghi
    ADD CONSTRAINT tien_nghi_pkey PRIMARY KEY (tn_ma);


--
-- Name: tiennghi_phong tiennghi_phong_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tiennghi_phong
    ADD CONSTRAINT tiennghi_phong_pkey PRIMARY KEY (tn_ma, phong_ma, pha_ma);


--
-- Name: tiennghi_sanh tiennghi_sanh_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tiennghi_sanh
    ADD CONSTRAINT tiennghi_sanh_pkey PRIMARY KEY (tn_ma, sanh_ma, sha_ma);


--
-- Name: tinh tinh_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tinh
    ADD CONSTRAINT tinh_pkey PRIMARY KEY (th_ma);


--
-- Name: trang_thai_duyet_phong trang_thai_duyet_phong_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.trang_thai_duyet_phong
    ADD CONSTRAINT trang_thai_duyet_phong_pkey PRIMARY KEY (ttdp_ma);


--
-- Name: trang_thai_phong trang_thai_phong_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.trang_thai_phong
    ADD CONSTRAINT trang_thai_phong_pkey PRIMARY KEY (ttp_ma);


--
-- Name: trangthaidon trangthaidon_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.trangthaidon
    ADD CONSTRAINT trangthaidon_pkey PRIMARY KEY (ttd_ma);


--
-- Name: trangthailichtrinh trangthailichtrinh_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.trangthailichtrinh
    ADD CONSTRAINT trangthailichtrinh_pkey PRIMARY KEY (ttlt_ma);


--
-- Name: trangthaisanh trangthaisanh_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.trangthaisanh
    ADD CONSTRAINT trangthaisanh_pkey PRIMARY KEY (tts_ma);


--
-- Name: tang unq_khu_tang_ten; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tang
    ADD CONSTRAINT unq_khu_tang_ten UNIQUE (khu_ma, tang_ten);


--
-- Name: xa xa_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.xa
    ADD CONSTRAINT xa_pkey PRIMARY KEY (xa_ma);


--
-- Name: yeucauxulysuco_kdl yeucauxulysuco_kdl_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.yeucauxulysuco_kdl
    ADD CONSTRAINT yeucauxulysuco_kdl_pkey PRIMARY KEY (ycxlsc_kdl_ma);


--
-- Name: yeucauxulysuco_ks yeucauxulysuco_ks_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.yeucauxulysuco_ks
    ADD CONSTRAINT yeucauxulysuco_ks_pkey PRIMARY KEY (ycxlsc_ks_ma);


--
-- Name: yeucauxulysuco_nh yeucauxulysuco_nh_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.yeucauxulysuco_nh
    ADD CONSTRAINT yeucauxulysuco_nh_pkey PRIMARY KEY (ycxlsc_nh_ma);


--
-- Name: idx_bf_codouong_du_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_bf_codouong_du_ma ON public.bf_co_douong USING btree (du_ma);


--
-- Name: idx_bf_comon_mon_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_bf_comon_mon_ma ON public.bf_co_mon USING btree (mon_ma);


--
-- Name: idx_buffet_ndv_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_buffet_ndv_ma ON public.buffet USING btree (ndv_ma);


--
-- Name: idx_buffet_nh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_buffet_nh_ma ON public.buffet USING btree (nh_ma);


--
-- Name: idx_cthd_bf_bf_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cthd_bf_bf_ma ON public.chitiethd_bf USING btree (bf_ma);


--
-- Name: idx_cthd_bf_hdnh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cthd_bf_hdnh_ma ON public.chitiethd_bf USING btree (hdnh_ma);


--
-- Name: idx_cthd_bf_lvbf_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cthd_bf_lvbf_ma ON public.chitiethd_bf USING btree (lvbf_ma);


--
-- Name: idx_cthd_douong_du_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cthd_douong_du_ma ON public.chitiethd_douong USING btree (du_ma);


--
-- Name: idx_cthd_douong_hdnh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cthd_douong_hdnh_ma ON public.chitiethd_douong USING btree (hdnh_ma);


--
-- Name: idx_cthd_douong_sizedu_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cthd_douong_sizedu_ma ON public.chitiethd_douong USING btree (sizedu_ma);


--
-- Name: idx_cthd_dvks_dvks_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cthd_dvks_dvks_ma ON public.chitiethd_dvks USING btree (dvks_ma);


--
-- Name: idx_cthd_dvks_hdks_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cthd_dvks_hdks_ma ON public.chitiethd_dvks USING btree (hdks_ma);


--
-- Name: idx_cthd_mon_hdnh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cthd_mon_hdnh_ma ON public.chitiethd_mon USING btree (hdnh_ma);


--
-- Name: idx_cthd_mon_mon_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cthd_mon_mon_ma ON public.chitiethd_mon USING btree (mon_ma);


--
-- Name: idx_cthd_mon_sizema_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cthd_mon_sizema_ma ON public.chitiethd_mon USING btree (sizema_ma);


--
-- Name: idx_cthd_phong_hdks_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cthd_phong_hdks_ma ON public.chitiethd_phong USING btree (hdks_ma);


--
-- Name: idx_cthd_phong_kg_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cthd_phong_kg_ma ON public.chitiethd_phong USING btree (kg_ma);


--
-- Name: idx_cthd_phong_phong_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cthd_phong_phong_ma ON public.chitiethd_phong USING btree (phong_ma);


--
-- Name: idx_cthd_sanh_hdks_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cthd_sanh_hdks_ma ON public.chitiethd_sanh USING btree (hdks_ma);


--
-- Name: idx_cthd_sanh_kgs_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cthd_sanh_kgs_ma ON public.chitiethd_sanh USING btree (kgs_ma);


--
-- Name: idx_cthd_sanh_sanh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cthd_sanh_sanh_ma ON public.chitiethd_sanh USING btree (sanh_ma);


--
-- Name: idx_cttt_hdks_hdks_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cttt_hdks_hdks_ma ON public.chitiettrangthai_hdks USING btree (hdks_ma);


--
-- Name: idx_cttt_hdks_ttd_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cttt_hdks_ttd_ma ON public.chitiettrangthai_hdks USING btree (ttd_ma);


--
-- Name: idx_cttt_hdnh_hdnh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cttt_hdnh_hdnh_ma ON public.chitiettrangthai_hdnh USING btree (hdnh_ma);


--
-- Name: idx_cttt_hdnh_ttd_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cttt_hdnh_ttd_ma ON public.chitiettrangthai_hdnh USING btree (ttd_ma);


--
-- Name: idx_cttt_phong_kg_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cttt_phong_kg_ma ON public.chi_tiet_tt_phong USING btree (kg_ma);


--
-- Name: idx_cttt_phong_phong_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cttt_phong_phong_ma ON public.chi_tiet_tt_phong USING btree (phong_ma);


--
-- Name: idx_cttt_phong_ttp_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cttt_phong_ttp_ma ON public.chi_tiet_tt_phong USING btree (ttp_ma);


--
-- Name: idx_cttt_sanh_kgs_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cttt_sanh_kgs_ma ON public.chitiettrangthaisanh USING btree (kgs_ma);


--
-- Name: idx_cttt_sanh_sanh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cttt_sanh_sanh_ma ON public.chitiettrangthaisanh USING btree (sanh_ma);


--
-- Name: idx_cttt_sanh_tts_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cttt_sanh_tts_ma ON public.chitiettrangthaisanh USING btree (tts_ma);


--
-- Name: idx_ctttlt_lt_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ctttlt_lt_ma ON public.chitiettrangthailichtrinh USING btree (lt_ma);


--
-- Name: idx_ctttlt_ttlt_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ctttlt_ttlt_ma ON public.chitiettrangthailichtrinh USING btree (ttlt_ma);


--
-- Name: idx_dg_bf_bf_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dg_bf_bf_ma ON public.danhgiabf USING btree (bf_ma);


--
-- Name: idx_dg_bf_hdnh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dg_bf_hdnh_ma ON public.danhgiabf USING btree (hdnh_ma);


--
-- Name: idx_dg_douong_du_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dg_douong_du_ma ON public.danhgiadouong USING btree (du_ma);


--
-- Name: idx_dg_douong_hdnh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dg_douong_hdnh_ma ON public.danhgiadouong USING btree (hdnh_ma);


--
-- Name: idx_dg_dvks_dvks_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dg_dvks_dvks_ma ON public.danhgiadichvuks USING btree (dvks_ma);


--
-- Name: idx_dg_dvks_hdks_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dg_dvks_hdks_ma ON public.danhgiadichvuks USING btree (hdks_ma);


--
-- Name: idx_dg_mon_hdnh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dg_mon_hdnh_ma ON public.danhgiamon USING btree (hdnh_ma);


--
-- Name: idx_dg_mon_mon_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dg_mon_mon_ma ON public.danhgiamon USING btree (mon_ma);


--
-- Name: idx_dg_phong_hdks_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dg_phong_hdks_ma ON public.danhgiaphong USING btree (hdks_ma);


--
-- Name: idx_dg_phong_phong_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dg_phong_phong_ma ON public.danhgiaphong USING btree (phong_ma);


--
-- Name: idx_dg_sanh_hdks_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dg_sanh_hdks_ma ON public.danhgiasanh USING btree (hdks_ma);


--
-- Name: idx_dg_sanh_sanh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dg_sanh_sanh_ma ON public.danhgiasanh USING btree (sanh_ma);


--
-- Name: idx_dia_chi_xa_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dia_chi_xa_ma ON public.dia_chi USING btree (xa_ma);


--
-- Name: idx_dichvu_kdl_ndv_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dichvu_kdl_ndv_ma ON public.dichvu_kdl USING btree (ndv_ma);


--
-- Name: idx_dichvuks_dmdvks_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dichvuks_dmdvks_ma ON public.dichvuks USING btree (dmdvks_ma);


--
-- Name: idx_dichvuks_ha_dvks_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dichvuks_ha_dvks_ma ON public.dichvuks_hinhanh USING btree (dvks_ma);


--
-- Name: idx_dichvuks_ldvdl_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dichvuks_ldvdl_ma ON public.dichvuks USING btree (ldvdl_ma);


--
-- Name: idx_dichvuks_ndv_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dichvuks_ndv_ma ON public.dichvuks USING btree (ndv_ma);


--
-- Name: idx_dmdichvuks_ks_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dmdichvuks_ks_ma ON public.danhmucdichvuks USING btree (ks_ma);


--
-- Name: idx_dmdouong_nh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dmdouong_nh_ma ON public.danhmucdouong USING btree (nh_ma);


--
-- Name: idx_dmdtq_kdl_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dmdtq_kdl_ma ON public.danhmucdiemthamquan USING btree (kdl_ma);


--
-- Name: idx_dmdvkdl_kdl_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dmdvkdl_kdl_ma ON public.danhmucdv_kdl USING btree (kdl_ma);


--
-- Name: idx_dmmon_nh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dmmon_nh_ma ON public.danhmucmon USING btree (nh_ma);


--
-- Name: idx_dmphong_hinhanh_dmp_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dmphong_hinhanh_dmp_ma ON public.dmp_hinhanh USING btree (dmp_ma);


--
-- Name: idx_dmphong_ks_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dmphong_ks_ma ON public.danhmucphong USING btree (ks_ma);


--
-- Name: idx_douong_dmdu_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_douong_dmdu_ma ON public.douong USING btree (dmdu_ma);


--
-- Name: idx_douong_ldu_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_douong_ldu_ma ON public.douong USING btree (ldu_ma);


--
-- Name: idx_douong_ndv_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_douong_ndv_ma ON public.douong USING btree (ndv_ma);


--
-- Name: idx_gia_dich_vu_dvks_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_gia_dich_vu_dvks_ma ON public.gia_dich_vu USING btree (dvks_ma);


--
-- Name: idx_gia_phong_kg_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_gia_phong_kg_ma ON public.gia_phong USING btree (kg_ma);


--
-- Name: idx_gia_phong_phong_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_gia_phong_phong_ma ON public.gia_phong USING btree (phong_ma);


--
-- Name: idx_gia_thue_sanh_kgs_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_gia_thue_sanh_kgs_ma ON public.gia_thue_sanh USING btree (kgs_ma);


--
-- Name: idx_gia_thue_sanh_sanh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_gia_thue_sanh_sanh_ma ON public.gia_thue_sanh USING btree (sanh_ma);


--
-- Name: idx_giabuffet_bf_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_giabuffet_bf_ma ON public.giabuffet USING btree (bf_ma);


--
-- Name: idx_giabuffet_lvbf_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_giabuffet_lvbf_ma ON public.giabuffet USING btree (lvbf_ma);


--
-- Name: idx_giadouong_du_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_giadouong_du_ma ON public.giadouong USING btree (du_ma);


--
-- Name: idx_giadouong_sizedu_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_giadouong_sizedu_ma ON public.giadouong USING btree (sizedu_ma);


--
-- Name: idx_giamon_mon_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_giamon_mon_ma ON public.giamon USING btree (mon_ma);


--
-- Name: idx_giamon_sizema_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_giamon_sizema_ma ON public.giamon USING btree (sizema_ma);


--
-- Name: idx_hdks_ks_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_hdks_ks_ma ON public.hoadonkhachsan USING btree (ks_ma);


--
-- Name: idx_hdks_lt_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_hdks_lt_ma ON public.hoadonkhachsan USING btree (lt_ma);


--
-- Name: idx_hdks_mgg_ks_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_hdks_mgg_ks_ma ON public.hoadonkhachsan USING btree (mgg_ks_ma);


--
-- Name: idx_hdks_mgg_san_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_hdks_mgg_san_ma ON public.hoadonkhachsan USING btree (mgg_san_ma);


--
-- Name: idx_hdks_pttt_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_hdks_pttt_ma ON public.hoadonkhachsan USING btree (pttt_ma);


--
-- Name: idx_hdnh_lt_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_hdnh_lt_ma ON public.hoadonnhahang USING btree (lt_ma);


--
-- Name: idx_hdnh_mgg_nh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_hdnh_mgg_nh_ma ON public.hoadonnhahang USING btree (mgg_nh_ma);


--
-- Name: idx_hdnh_mgg_san_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_hdnh_mgg_san_ma ON public.hoadonnhahang USING btree (mgg_san_ma);


--
-- Name: idx_hdnh_nh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_hdnh_nh_ma ON public.hoadonnhahang USING btree (nh_ma);


--
-- Name: idx_hdnh_pttt_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_hdnh_pttt_ma ON public.hoadonnhahang USING btree (pttt_ma);


--
-- Name: idx_hinhanh_bf_bf_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_hinhanh_bf_bf_ma ON public.hinhanhbuffet USING btree (bf_ma);


--
-- Name: idx_hinhanh_du_du_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_hinhanh_du_du_ma ON public.hinhanhdouong USING btree (du_ma);


--
-- Name: idx_hinhanh_ks_ks_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_hinhanh_ks_ks_ma ON public.hinhanhkhachsan USING btree (ks_ma);


--
-- Name: idx_hinhanh_mon_mon_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_hinhanh_mon_mon_ma ON public.hinhanhmon USING btree (mon_ma);


--
-- Name: idx_hinhanh_nh_nh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_hinhanh_nh_nh_ma ON public.hinhanhnhahang USING btree (nh_ma);


--
-- Name: idx_hinhanh_phong_phong_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_hinhanh_phong_phong_ma ON public.hinhanhphong USING btree (phong_ma);


--
-- Name: idx_hoantien_ks_ycxlsc_ks_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_hoantien_ks_ycxlsc_ks_ma ON public.hoantien_ks USING btree (ycxlsc_ks_ma);


--
-- Name: idx_hoantien_nh_ycxlsc_nh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_hoantien_nh_ycxlsc_nh_ma ON public.hoantien_nh USING btree (ycxlsc_nh_ma);


--
-- Name: idx_khachhang_dc_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_khachhang_dc_ma ON public.khachhang USING btree (dc_ma);


--
-- Name: idx_khachsan_dc_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_khachsan_dc_ma ON public.khachsan USING btree (dc_ma);


--
-- Name: idx_khu_ks_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_khu_ks_ma ON public.khu USING btree (ks_ma);


--
-- Name: idx_khudichvu_kdl_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_khudichvu_kdl_ma ON public.khudichvu USING btree (kdl_ma);


--
-- Name: idx_khudulich_dc_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_khudulich_dc_ma ON public.khudulich USING btree (dc_ma);


--
-- Name: idx_lichtrinh_kh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_lichtrinh_kh_ma ON public.lichtrinh USING btree (kh_ma);


--
-- Name: idx_mcsc_ks_ycxlsc_ks_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_mcsc_ks_ycxlsc_ks_ma ON public.minhchungsuco_ks USING btree (ycxlsc_ks_ma);


--
-- Name: idx_mcsc_nh_ycxlsc_nh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_mcsc_nh_ycxlsc_nh_ma ON public.minhchungsuco_nh USING btree (ycxlsc_nh_ma);


--
-- Name: idx_mgg_khachsan_ks_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_mgg_khachsan_ks_ma ON public.magiamgiakhachsan USING btree (ks_ma);


--
-- Name: idx_mgg_nhahang_nh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_mgg_nhahang_nh_ma ON public.magiamgianhahang USING btree (nh_ma);


--
-- Name: idx_mgg_san_stmdtl_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_mgg_san_stmdtl_ma ON public.magiamgiasan USING btree (stmdtl_ma);


--
-- Name: idx_mon_dmm_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_mon_dmm_ma ON public.mon USING btree (dmm_ma);


--
-- Name: idx_mon_lm_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_mon_lm_ma ON public.mon USING btree (lm_ma);


--
-- Name: idx_mon_ndv_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_mon_ndv_ma ON public.mon USING btree (ndv_ma);


--
-- Name: idx_nganhdichvu_ndv_cha; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_nganhdichvu_ndv_cha ON public.nganhdichvu USING btree (ndv_cha);


--
-- Name: idx_nhahang_dc_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_nhahang_dc_ma ON public.nhahang USING btree (dc_ma);


--
-- Name: idx_phichieckhau_ndv_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_phichieckhau_ndv_ma ON public.phichieckhausan USING btree (ndv_ma);


--
-- Name: idx_phichieckhau_stmdtl_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_phichieckhau_stmdtl_ma ON public.phichieckhausan USING btree (stmdtl_ma);


--
-- Name: idx_phong_dmp_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_phong_dmp_ma ON public.phong USING btree (dmp_ma);


--
-- Name: idx_phong_lp_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_phong_lp_ma ON public.phong USING btree (lp_ma);


--
-- Name: idx_phong_ndv_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_phong_ndv_ma ON public.phong USING btree (ndv_ma);


--
-- Name: idx_phong_tang_stt; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_phong_tang_stt ON public.phong USING btree (tang_stt);


--
-- Name: idx_pp_hdks_hdks_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_pp_hdks_hdks_ma ON public.phuphi_hdks USING btree (hdks_ma);


--
-- Name: idx_pp_hdnh_hdnh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_pp_hdnh_hdnh_ma ON public.phuphihoadonnhahang USING btree (hdnh_ma);


--
-- Name: idx_pphuydon_ks_ks_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_pphuydon_ks_ks_ma ON public.phuphihuydonks USING btree (ks_ma);


--
-- Name: idx_pphuydon_nh_nh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_pphuydon_nh_nh_ma ON public.phuphihuydonnhahang USING btree (nh_ma);


--
-- Name: idx_sanh_hinhanh_sanh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_sanh_hinhanh_sanh_ma ON public.sanh_hinhanh USING btree (sanh_ma);


--
-- Name: idx_sanh_ndv_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_sanh_ndv_ma ON public.sanh USING btree (ndv_ma);


--
-- Name: idx_sanh_tang_stt; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_sanh_tang_stt ON public.sanh USING btree (tang_stt);


--
-- Name: idx_tang_khu_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tang_khu_ma ON public.tang USING btree (khu_ma);


--
-- Name: idx_thongbao_ks_ks_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_thongbao_ks_ks_ma ON public.thongbao_ks USING btree (ks_ma);


--
-- Name: idx_thongbao_nh_nh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_thongbao_nh_nh_ma ON public.thongbao_nh USING btree (nh_ma);


--
-- Name: idx_ttnt_kdl_kdl_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ttnt_kdl_kdl_ma ON public.thongtinnhantien_khudulich USING btree (kdl_ma);


--
-- Name: idx_ttnt_kh_kh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ttnt_kh_kh_ma ON public.thongtinnhantien_khachhang USING btree (kh_ma);


--
-- Name: idx_ttnt_ks_ks_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ttnt_ks_ks_ma ON public.thongtinnhantien_khachsan USING btree (ks_ma);


--
-- Name: idx_ttnt_nh_nh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ttnt_nh_nh_ma ON public.thongtinnhantien_nhahang USING btree (nh_ma);


--
-- Name: idx_ttnt_stmdtl_stmdtl_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ttnt_stmdtl_stmdtl_ma ON public.thongtinnhantien_stmdtdl USING btree (stmdtl_ma);


--
-- Name: idx_xa_th_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_xa_th_ma ON public.xa USING btree (th_ma);


--
-- Name: idx_ycxlsc_ks_hdks_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ycxlsc_ks_hdks_ma ON public.yeucauxulysuco_ks USING btree (hdks_ma);


--
-- Name: idx_ycxlsc_nh_hdnh_ma; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ycxlsc_nh_hdnh_ma ON public.yeucauxulysuco_nh USING btree (hdnh_ma);


--
-- Name: phong trg_check_duplicate_room_name; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_check_duplicate_room_name BEFORE INSERT OR UPDATE ON public.phong FOR EACH ROW EXECUTE FUNCTION public.check_duplicate_room_name();


--
-- Name: bf_co_douong bf_co_douong_bf_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bf_co_douong
    ADD CONSTRAINT bf_co_douong_bf_ma_fkey FOREIGN KEY (bf_ma) REFERENCES public.buffet(bf_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: bf_co_douong bf_co_douong_du_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bf_co_douong
    ADD CONSTRAINT bf_co_douong_du_ma_fkey FOREIGN KEY (du_ma) REFERENCES public.douong(du_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: bf_co_mon bf_co_mon_bf_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bf_co_mon
    ADD CONSTRAINT bf_co_mon_bf_ma_fkey FOREIGN KEY (bf_ma) REFERENCES public.buffet(bf_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: bf_co_mon bf_co_mon_mon_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bf_co_mon
    ADD CONSTRAINT bf_co_mon_mon_ma_fkey FOREIGN KEY (mon_ma) REFERENCES public.mon(mon_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: buffet buffet_ndv_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.buffet
    ADD CONSTRAINT buffet_ndv_ma_fkey FOREIGN KEY (ndv_ma) REFERENCES public.nganhdichvu(ndv_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: buffet buffet_nh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.buffet
    ADD CONSTRAINT buffet_nh_ma_fkey FOREIGN KEY (nh_ma) REFERENCES public.nhahang(nh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chi_tiet_tt_duyet_phong chi_tiet_tt_duyet_phong_phong_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chi_tiet_tt_duyet_phong
    ADD CONSTRAINT chi_tiet_tt_duyet_phong_phong_ma_fkey FOREIGN KEY (phong_ma) REFERENCES public.phong(phong_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chi_tiet_tt_duyet_phong chi_tiet_tt_duyet_phong_ttdp_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chi_tiet_tt_duyet_phong
    ADD CONSTRAINT chi_tiet_tt_duyet_phong_ttdp_ma_fkey FOREIGN KEY (ttdp_ma) REFERENCES public.trang_thai_duyet_phong(ttdp_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chi_tiet_tt_phong chi_tiet_tt_phong_kg_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chi_tiet_tt_phong
    ADD CONSTRAINT chi_tiet_tt_phong_kg_ma_fkey FOREIGN KEY (kg_ma) REFERENCES public.phong_khung_gio(kg_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: chi_tiet_tt_phong chi_tiet_tt_phong_phong_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chi_tiet_tt_phong
    ADD CONSTRAINT chi_tiet_tt_phong_phong_ma_fkey FOREIGN KEY (phong_ma) REFERENCES public.phong(phong_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chi_tiet_tt_phong chi_tiet_tt_phong_ttp_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chi_tiet_tt_phong
    ADD CONSTRAINT chi_tiet_tt_phong_ttp_ma_fkey FOREIGN KEY (ttp_ma) REFERENCES public.trang_thai_phong(ttp_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: chitiethd_bf chitiethd_bf_bf_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethd_bf
    ADD CONSTRAINT chitiethd_bf_bf_ma_fkey FOREIGN KEY (bf_ma) REFERENCES public.buffet(bf_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: chitiethd_bf chitiethd_bf_hdnh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethd_bf
    ADD CONSTRAINT chitiethd_bf_hdnh_ma_fkey FOREIGN KEY (hdnh_ma) REFERENCES public.hoadonnhahang(hdnh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chitiethd_bf chitiethd_bf_lvbf_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethd_bf
    ADD CONSTRAINT chitiethd_bf_lvbf_ma_fkey FOREIGN KEY (lvbf_ma) REFERENCES public.loaivebuffet(lvbf_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: chitiethd_douong chitiethd_douong_du_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethd_douong
    ADD CONSTRAINT chitiethd_douong_du_ma_fkey FOREIGN KEY (du_ma) REFERENCES public.douong(du_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: chitiethd_douong chitiethd_douong_hdnh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethd_douong
    ADD CONSTRAINT chitiethd_douong_hdnh_ma_fkey FOREIGN KEY (hdnh_ma) REFERENCES public.hoadonnhahang(hdnh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chitiethd_douong chitiethd_douong_sizedu_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethd_douong
    ADD CONSTRAINT chitiethd_douong_sizedu_ma_fkey FOREIGN KEY (sizedu_ma) REFERENCES public.sizedouong(sizedu_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: chitiethd_dvks chitiethd_dvks_dvks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethd_dvks
    ADD CONSTRAINT chitiethd_dvks_dvks_ma_fkey FOREIGN KEY (dvks_ma) REFERENCES public.dichvuks(dvks_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: chitiethd_dvks chitiethd_dvks_hdks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethd_dvks
    ADD CONSTRAINT chitiethd_dvks_hdks_ma_fkey FOREIGN KEY (hdks_ma) REFERENCES public.hoadonkhachsan(hdks_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chitiethd_mon chitiethd_mon_hdnh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethd_mon
    ADD CONSTRAINT chitiethd_mon_hdnh_ma_fkey FOREIGN KEY (hdnh_ma) REFERENCES public.hoadonnhahang(hdnh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chitiethd_mon chitiethd_mon_mon_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethd_mon
    ADD CONSTRAINT chitiethd_mon_mon_ma_fkey FOREIGN KEY (mon_ma) REFERENCES public.mon(mon_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: chitiethd_mon chitiethd_mon_sizema_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethd_mon
    ADD CONSTRAINT chitiethd_mon_sizema_ma_fkey FOREIGN KEY (sizema_ma) REFERENCES public.sizemonan(sizema_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: chitiethd_phong chitiethd_phong_hdks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethd_phong
    ADD CONSTRAINT chitiethd_phong_hdks_ma_fkey FOREIGN KEY (hdks_ma) REFERENCES public.hoadonkhachsan(hdks_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chitiethd_phong chitiethd_phong_kg_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethd_phong
    ADD CONSTRAINT chitiethd_phong_kg_ma_fkey FOREIGN KEY (kg_ma) REFERENCES public.phong_khung_gio(kg_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: chitiethd_phong chitiethd_phong_phong_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethd_phong
    ADD CONSTRAINT chitiethd_phong_phong_ma_fkey FOREIGN KEY (phong_ma) REFERENCES public.phong(phong_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: chitiethd_sanh chitiethd_sanh_hdks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethd_sanh
    ADD CONSTRAINT chitiethd_sanh_hdks_ma_fkey FOREIGN KEY (hdks_ma) REFERENCES public.hoadonkhachsan(hdks_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chitiethd_sanh chitiethd_sanh_kgs_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethd_sanh
    ADD CONSTRAINT chitiethd_sanh_kgs_ma_fkey FOREIGN KEY (kgs_ma) REFERENCES public.sanh_khung_gio(kgs_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: chitiethd_sanh chitiethd_sanh_sanh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethd_sanh
    ADD CONSTRAINT chitiethd_sanh_sanh_ma_fkey FOREIGN KEY (sanh_ma) REFERENCES public.sanh(sanh_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: chitiethoadondiemthamquan chitiethoadondiemthamquan_dtq_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethoadondiemthamquan
    ADD CONSTRAINT chitiethoadondiemthamquan_dtq_ma_fkey FOREIGN KEY (dtq_ma) REFERENCES public.diem_tham_quan(dtq_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: chitiethoadondiemthamquan chitiethoadondiemthamquan_dtv_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethoadondiemthamquan
    ADD CONSTRAINT chitiethoadondiemthamquan_dtv_ma_fkey FOREIGN KEY (dtv_ma) REFERENCES public.doi_tuong_ve(dtv_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: chitiethoadondiemthamquan chitiethoadondiemthamquan_hd_kdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiethoadondiemthamquan
    ADD CONSTRAINT chitiethoadondiemthamquan_hd_kdl_ma_fkey FOREIGN KEY (hd_kdl_ma) REFERENCES public.hoadonkhudulich(hd_kdl_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chitietkhomgg_khachsan chitietkhomgg_khachsan_kh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitietkhomgg_khachsan
    ADD CONSTRAINT chitietkhomgg_khachsan_kh_ma_fkey FOREIGN KEY (kh_ma) REFERENCES public.khachhang(kh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chitietkhomgg_khachsan chitietkhomgg_khachsan_mgg_ks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitietkhomgg_khachsan
    ADD CONSTRAINT chitietkhomgg_khachsan_mgg_ks_ma_fkey FOREIGN KEY (mgg_ks_ma) REFERENCES public.magiamgiakhachsan(mgg_ks_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chitietkhomgg_khudulich chitietkhomgg_khudulich_kh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitietkhomgg_khudulich
    ADD CONSTRAINT chitietkhomgg_khudulich_kh_ma_fkey FOREIGN KEY (kh_ma) REFERENCES public.khachhang(kh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chitietkhomgg_khudulich chitietkhomgg_khudulich_mgg_kdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitietkhomgg_khudulich
    ADD CONSTRAINT chitietkhomgg_khudulich_mgg_kdl_ma_fkey FOREIGN KEY (mgg_kdl_ma) REFERENCES public.magiamgiakhudulich(mgg_kdl_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chitietkhomgg_nhahang chitietkhomgg_nhahang_kh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitietkhomgg_nhahang
    ADD CONSTRAINT chitietkhomgg_nhahang_kh_ma_fkey FOREIGN KEY (kh_ma) REFERENCES public.khachhang(kh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chitietkhomgg_nhahang chitietkhomgg_nhahang_mgg_nh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitietkhomgg_nhahang
    ADD CONSTRAINT chitietkhomgg_nhahang_mgg_nh_ma_fkey FOREIGN KEY (mgg_nh_ma) REFERENCES public.magiamgianhahang(mgg_nh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chitietkhomgg_san chitietkhomgg_san_kh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitietkhomgg_san
    ADD CONSTRAINT chitietkhomgg_san_kh_ma_fkey FOREIGN KEY (kh_ma) REFERENCES public.khachhang(kh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chitietkhomgg_san chitietkhomgg_san_mgg_san_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitietkhomgg_san
    ADD CONSTRAINT chitietkhomgg_san_mgg_san_ma_fkey FOREIGN KEY (mgg_san_ma) REFERENCES public.magiamgiasan(mgg_san_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chitiettrangthai_hdkdl chitiettrangthai_hdkdl_hd_kdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiettrangthai_hdkdl
    ADD CONSTRAINT chitiettrangthai_hdkdl_hd_kdl_ma_fkey FOREIGN KEY (hd_kdl_ma) REFERENCES public.hoadonkhudulich(hd_kdl_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chitiettrangthai_hdkdl chitiettrangthai_hdkdl_ttd_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiettrangthai_hdkdl
    ADD CONSTRAINT chitiettrangthai_hdkdl_ttd_ma_fkey FOREIGN KEY (ttd_ma) REFERENCES public.trangthaidon(ttd_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: chitiettrangthai_hdks chitiettrangthai_hdks_hdks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiettrangthai_hdks
    ADD CONSTRAINT chitiettrangthai_hdks_hdks_ma_fkey FOREIGN KEY (hdks_ma) REFERENCES public.hoadonkhachsan(hdks_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chitiettrangthai_hdks chitiettrangthai_hdks_ttd_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiettrangthai_hdks
    ADD CONSTRAINT chitiettrangthai_hdks_ttd_ma_fkey FOREIGN KEY (ttd_ma) REFERENCES public.trangthaidon(ttd_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: chitiettrangthai_hdnh chitiettrangthai_hdnh_hdnh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiettrangthai_hdnh
    ADD CONSTRAINT chitiettrangthai_hdnh_hdnh_ma_fkey FOREIGN KEY (hdnh_ma) REFERENCES public.hoadonnhahang(hdnh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chitiettrangthai_hdnh chitiettrangthai_hdnh_ttd_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiettrangthai_hdnh
    ADD CONSTRAINT chitiettrangthai_hdnh_ttd_ma_fkey FOREIGN KEY (ttd_ma) REFERENCES public.trangthaidon(ttd_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: chitiettrangthailichtrinh chitiettrangthailichtrinh_lt_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiettrangthailichtrinh
    ADD CONSTRAINT chitiettrangthailichtrinh_lt_ma_fkey FOREIGN KEY (lt_ma) REFERENCES public.lichtrinh(lt_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chitiettrangthailichtrinh chitiettrangthailichtrinh_ttlt_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiettrangthailichtrinh
    ADD CONSTRAINT chitiettrangthailichtrinh_ttlt_ma_fkey FOREIGN KEY (ttlt_ma) REFERENCES public.trangthailichtrinh(ttlt_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: chitiettrangthaisanh chitiettrangthaisanh_kgs_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiettrangthaisanh
    ADD CONSTRAINT chitiettrangthaisanh_kgs_ma_fkey FOREIGN KEY (kgs_ma) REFERENCES public.sanh_khung_gio(kgs_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: chitiettrangthaisanh chitiettrangthaisanh_sanh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiettrangthaisanh
    ADD CONSTRAINT chitiettrangthaisanh_sanh_ma_fkey FOREIGN KEY (sanh_ma) REFERENCES public.sanh(sanh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chitiettrangthaisanh chitiettrangthaisanh_tts_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chitiettrangthaisanh
    ADD CONSTRAINT chitiettrangthaisanh_tts_ma_fkey FOREIGN KEY (tts_ma) REFERENCES public.trangthaisanh(tts_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: danhgiabf danhgiabf_bf_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhgiabf
    ADD CONSTRAINT danhgiabf_bf_ma_fkey FOREIGN KEY (bf_ma) REFERENCES public.buffet(bf_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: danhgiabf danhgiabf_hdnh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhgiabf
    ADD CONSTRAINT danhgiabf_hdnh_ma_fkey FOREIGN KEY (hdnh_ma) REFERENCES public.hoadonnhahang(hdnh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: danhgiadichvuks danhgiadichvuks_dvks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhgiadichvuks
    ADD CONSTRAINT danhgiadichvuks_dvks_ma_fkey FOREIGN KEY (dvks_ma) REFERENCES public.dichvuks(dvks_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: danhgiadichvuks danhgiadichvuks_hdks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhgiadichvuks
    ADD CONSTRAINT danhgiadichvuks_hdks_ma_fkey FOREIGN KEY (hdks_ma) REFERENCES public.hoadonkhachsan(hdks_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: danhgiadiemthamquan danhgiadiemthamquan_dtq_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhgiadiemthamquan
    ADD CONSTRAINT danhgiadiemthamquan_dtq_ma_fkey FOREIGN KEY (dtq_ma) REFERENCES public.diem_tham_quan(dtq_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: danhgiadiemthamquan danhgiadiemthamquan_hd_kdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhgiadiemthamquan
    ADD CONSTRAINT danhgiadiemthamquan_hd_kdl_ma_fkey FOREIGN KEY (hd_kdl_ma) REFERENCES public.hoadonkhudulich(hd_kdl_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: danhgiadouong danhgiadouong_du_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhgiadouong
    ADD CONSTRAINT danhgiadouong_du_ma_fkey FOREIGN KEY (du_ma) REFERENCES public.douong(du_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: danhgiadouong danhgiadouong_hdnh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhgiadouong
    ADD CONSTRAINT danhgiadouong_hdnh_ma_fkey FOREIGN KEY (hdnh_ma) REFERENCES public.hoadonnhahang(hdnh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: danhgiakdl danhgiakdl_dvkdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhgiakdl
    ADD CONSTRAINT danhgiakdl_dvkdl_ma_fkey FOREIGN KEY (dvkdl_ma) REFERENCES public.dichvu_kdl(dvkdl_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: danhgiakdl danhgiakdl_hd_kdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhgiakdl
    ADD CONSTRAINT danhgiakdl_hd_kdl_ma_fkey FOREIGN KEY (hd_kdl_ma) REFERENCES public.hoadonkhudulich(hd_kdl_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: danhgiamon danhgiamon_hdnh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhgiamon
    ADD CONSTRAINT danhgiamon_hdnh_ma_fkey FOREIGN KEY (hdnh_ma) REFERENCES public.hoadonnhahang(hdnh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: danhgiamon danhgiamon_mon_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhgiamon
    ADD CONSTRAINT danhgiamon_mon_ma_fkey FOREIGN KEY (mon_ma) REFERENCES public.mon(mon_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: danhgiaphong danhgiaphong_hdks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhgiaphong
    ADD CONSTRAINT danhgiaphong_hdks_ma_fkey FOREIGN KEY (hdks_ma) REFERENCES public.hoadonkhachsan(hdks_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: danhgiaphong danhgiaphong_phong_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhgiaphong
    ADD CONSTRAINT danhgiaphong_phong_ma_fkey FOREIGN KEY (phong_ma) REFERENCES public.phong(phong_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: danhgiasanh danhgiasanh_hdks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhgiasanh
    ADD CONSTRAINT danhgiasanh_hdks_ma_fkey FOREIGN KEY (hdks_ma) REFERENCES public.hoadonkhachsan(hdks_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: danhgiasanh danhgiasanh_sanh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhgiasanh
    ADD CONSTRAINT danhgiasanh_sanh_ma_fkey FOREIGN KEY (sanh_ma) REFERENCES public.sanh(sanh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: danhmucdichvuks danhmucdichvuks_ks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhmucdichvuks
    ADD CONSTRAINT danhmucdichvuks_ks_ma_fkey FOREIGN KEY (ks_ma) REFERENCES public.khachsan(ks_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: danhmucdiemthamquan danhmucdiemthamquan_kdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhmucdiemthamquan
    ADD CONSTRAINT danhmucdiemthamquan_kdl_ma_fkey FOREIGN KEY (kdl_ma) REFERENCES public.khudulich(kdl_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: danhmucdouong danhmucdouong_nh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhmucdouong
    ADD CONSTRAINT danhmucdouong_nh_ma_fkey FOREIGN KEY (nh_ma) REFERENCES public.nhahang(nh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: danhmucdv_kdl danhmucdv_kdl_kdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhmucdv_kdl
    ADD CONSTRAINT danhmucdv_kdl_kdl_ma_fkey FOREIGN KEY (kdl_ma) REFERENCES public.khudulich(kdl_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: danhmucmon danhmucmon_nh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhmucmon
    ADD CONSTRAINT danhmucmon_nh_ma_fkey FOREIGN KEY (nh_ma) REFERENCES public.nhahang(nh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: danhmucphong danhmucphong_ks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.danhmucphong
    ADD CONSTRAINT danhmucphong_ks_ma_fkey FOREIGN KEY (ks_ma) REFERENCES public.khachsan(ks_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: dia_chi dia_chi_xa_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dia_chi
    ADD CONSTRAINT dia_chi_xa_ma_fkey FOREIGN KEY (xa_ma) REFERENCES public.xa(xa_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: dichvu_kdl dichvu_kdl_dmdvkdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dichvu_kdl
    ADD CONSTRAINT dichvu_kdl_dmdvkdl_ma_fkey FOREIGN KEY (dmdvkdl_ma) REFERENCES public.danhmucdv_kdl(dmdvkdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: dichvu_kdl dichvu_kdl_ldvkdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dichvu_kdl
    ADD CONSTRAINT dichvu_kdl_ldvkdl_ma_fkey FOREIGN KEY (ldvkdl_ma) REFERENCES public.loaidv_kdl(ldvkdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: dichvu_kdl dichvu_kdl_ndv_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dichvu_kdl
    ADD CONSTRAINT dichvu_kdl_ndv_ma_fkey FOREIGN KEY (ndv_ma) REFERENCES public.nganhdichvu(ndv_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: dichvuks dichvuks_dmdvks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dichvuks
    ADD CONSTRAINT dichvuks_dmdvks_ma_fkey FOREIGN KEY (dmdvks_ma) REFERENCES public.danhmucdichvuks(dmdvks_ma) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: dichvuks_hinhanh dichvuks_hinhanh_dvks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dichvuks_hinhanh
    ADD CONSTRAINT dichvuks_hinhanh_dvks_ma_fkey FOREIGN KEY (dvks_ma) REFERENCES public.dichvuks(dvks_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: dichvuks dichvuks_ldvdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dichvuks
    ADD CONSTRAINT dichvuks_ldvdl_ma_fkey FOREIGN KEY (ldvdl_ma) REFERENCES public.loaidichvuks(ldvks_ma) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: dichvuks dichvuks_ndv_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dichvuks
    ADD CONSTRAINT dichvuks_ndv_ma_fkey FOREIGN KEY (ndv_ma) REFERENCES public.nganhdichvu(ndv_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: diem_tham_quan diem_tham_quan_dmdtq_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.diem_tham_quan
    ADD CONSTRAINT diem_tham_quan_dmdtq_ma_fkey FOREIGN KEY (dmdtq_ma) REFERENCES public.danhmucdiemthamquan(dmdtq_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: diem_tham_quan diem_tham_quan_kdv_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.diem_tham_quan
    ADD CONSTRAINT diem_tham_quan_kdv_ma_fkey FOREIGN KEY (kdv_ma) REFERENCES public.khudichvu(kdv_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: diem_tham_quan diem_tham_quan_ldtq_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.diem_tham_quan
    ADD CONSTRAINT diem_tham_quan_ldtq_ma_fkey FOREIGN KEY (ldtq_ma) REFERENCES public.loaidiemthamquan(ldtq_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: diem_tham_quan diem_tham_quan_ndv_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.diem_tham_quan
    ADD CONSTRAINT diem_tham_quan_ndv_ma_fkey FOREIGN KEY (ndv_ma) REFERENCES public.nganhdichvu(ndv_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: dmp_hinhanh dmp_hinhanh_dmp_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dmp_hinhanh
    ADD CONSTRAINT dmp_hinhanh_dmp_ma_fkey FOREIGN KEY (dmp_ma) REFERENCES public.danhmucphong(dmp_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: douong douong_dmdu_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.douong
    ADD CONSTRAINT douong_dmdu_ma_fkey FOREIGN KEY (dmdu_ma) REFERENCES public.danhmucdouong(dmdu_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: douong douong_ldu_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.douong
    ADD CONSTRAINT douong_ldu_ma_fkey FOREIGN KEY (ldu_ma) REFERENCES public.loaidouong(ldu_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: douong douong_ndv_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.douong
    ADD CONSTRAINT douong_ndv_ma_fkey FOREIGN KEY (ndv_ma) REFERENCES public.nganhdichvu(ndv_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: gia_dich_vu gia_dich_vu_dvks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.gia_dich_vu
    ADD CONSTRAINT gia_dich_vu_dvks_ma_fkey FOREIGN KEY (dvks_ma) REFERENCES public.dichvuks(dvks_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: gia_dvkdl gia_dvkdl_dtv_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.gia_dvkdl
    ADD CONSTRAINT gia_dvkdl_dtv_ma_fkey FOREIGN KEY (dtv_ma) REFERENCES public.doi_tuong_ve(dtv_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: gia_dvkdl gia_dvkdl_dvkdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.gia_dvkdl
    ADD CONSTRAINT gia_dvkdl_dvkdl_ma_fkey FOREIGN KEY (dvkdl_ma) REFERENCES public.dichvu_kdl(dvkdl_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: gia_phong gia_phong_kg_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.gia_phong
    ADD CONSTRAINT gia_phong_kg_ma_fkey FOREIGN KEY (kg_ma) REFERENCES public.phong_khung_gio(kg_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: gia_phong gia_phong_phong_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.gia_phong
    ADD CONSTRAINT gia_phong_phong_ma_fkey FOREIGN KEY (phong_ma) REFERENCES public.phong(phong_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: gia_thue_sanh gia_thue_sanh_kgs_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.gia_thue_sanh
    ADD CONSTRAINT gia_thue_sanh_kgs_ma_fkey FOREIGN KEY (kgs_ma) REFERENCES public.sanh_khung_gio(kgs_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: gia_thue_sanh gia_thue_sanh_sanh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.gia_thue_sanh
    ADD CONSTRAINT gia_thue_sanh_sanh_ma_fkey FOREIGN KEY (sanh_ma) REFERENCES public.sanh(sanh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: giabuffet giabuffet_bf_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.giabuffet
    ADD CONSTRAINT giabuffet_bf_ma_fkey FOREIGN KEY (bf_ma) REFERENCES public.buffet(bf_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: giabuffet giabuffet_lvbf_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.giabuffet
    ADD CONSTRAINT giabuffet_lvbf_ma_fkey FOREIGN KEY (lvbf_ma) REFERENCES public.loaivebuffet(lvbf_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: giadouong giadouong_du_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.giadouong
    ADD CONSTRAINT giadouong_du_ma_fkey FOREIGN KEY (du_ma) REFERENCES public.douong(du_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: giadouong giadouong_sizedu_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.giadouong
    ADD CONSTRAINT giadouong_sizedu_ma_fkey FOREIGN KEY (sizedu_ma) REFERENCES public.sizedouong(sizedu_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: giamon giamon_mon_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.giamon
    ADD CONSTRAINT giamon_mon_ma_fkey FOREIGN KEY (mon_ma) REFERENCES public.mon(mon_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: giamon giamon_sizema_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.giamon
    ADD CONSTRAINT giamon_sizema_ma_fkey FOREIGN KEY (sizema_ma) REFERENCES public.sizemonan(sizema_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: giathamquan giathamquan_dtq_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.giathamquan
    ADD CONSTRAINT giathamquan_dtq_ma_fkey FOREIGN KEY (dtq_ma) REFERENCES public.diem_tham_quan(dtq_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: giathamquan giathamquan_dtv_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.giathamquan
    ADD CONSTRAINT giathamquan_dtv_ma_fkey FOREIGN KEY (dtv_ma) REFERENCES public.doi_tuong_ve(dtv_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: hinhanhbuffet hinhanhbuffet_bf_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hinhanhbuffet
    ADD CONSTRAINT hinhanhbuffet_bf_ma_fkey FOREIGN KEY (bf_ma) REFERENCES public.buffet(bf_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: hinhanhdouong hinhanhdouong_du_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hinhanhdouong
    ADD CONSTRAINT hinhanhdouong_du_ma_fkey FOREIGN KEY (du_ma) REFERENCES public.douong(du_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: hinhanhdtq hinhanhdtq_dtq_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hinhanhdtq
    ADD CONSTRAINT hinhanhdtq_dtq_ma_fkey FOREIGN KEY (dtq_ma) REFERENCES public.diem_tham_quan(dtq_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: hinhanhdvkdl hinhanhdvkdl_dvkdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hinhanhdvkdl
    ADD CONSTRAINT hinhanhdvkdl_dvkdl_ma_fkey FOREIGN KEY (dvkdl_ma) REFERENCES public.dichvu_kdl(dvkdl_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: hinhanhkdl hinhanhkdl_kdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hinhanhkdl
    ADD CONSTRAINT hinhanhkdl_kdl_ma_fkey FOREIGN KEY (kdl_ma) REFERENCES public.khudulich(kdl_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: hinhanhkhachsan hinhanhkhachsan_ks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hinhanhkhachsan
    ADD CONSTRAINT hinhanhkhachsan_ks_ma_fkey FOREIGN KEY (ks_ma) REFERENCES public.khachsan(ks_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: hinhanhmon hinhanhmon_mon_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hinhanhmon
    ADD CONSTRAINT hinhanhmon_mon_ma_fkey FOREIGN KEY (mon_ma) REFERENCES public.mon(mon_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: hinhanhnhahang hinhanhnhahang_nh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hinhanhnhahang
    ADD CONSTRAINT hinhanhnhahang_nh_ma_fkey FOREIGN KEY (nh_ma) REFERENCES public.nhahang(nh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: hinhanhphong hinhanhphong_phong_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hinhanhphong
    ADD CONSTRAINT hinhanhphong_phong_ma_fkey FOREIGN KEY (phong_ma) REFERENCES public.phong(phong_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: hoadondichvukdl hoadondichvukdl_dtv_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoadondichvukdl
    ADD CONSTRAINT hoadondichvukdl_dtv_ma_fkey FOREIGN KEY (dtv_ma) REFERENCES public.doi_tuong_ve(dtv_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: hoadondichvukdl hoadondichvukdl_dvkdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoadondichvukdl
    ADD CONSTRAINT hoadondichvukdl_dvkdl_ma_fkey FOREIGN KEY (dvkdl_ma) REFERENCES public.dichvu_kdl(dvkdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: hoadondichvukdl hoadondichvukdl_hd_kdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoadondichvukdl
    ADD CONSTRAINT hoadondichvukdl_hd_kdl_ma_fkey FOREIGN KEY (hd_kdl_ma) REFERENCES public.hoadonkhudulich(hd_kdl_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: hoadonkhachsan hoadonkhachsan_ks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoadonkhachsan
    ADD CONSTRAINT hoadonkhachsan_ks_ma_fkey FOREIGN KEY (ks_ma) REFERENCES public.khachsan(ks_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: hoadonkhachsan hoadonkhachsan_lt_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoadonkhachsan
    ADD CONSTRAINT hoadonkhachsan_lt_ma_fkey FOREIGN KEY (lt_ma) REFERENCES public.lichtrinh(lt_ma) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: hoadonkhachsan hoadonkhachsan_mgg_ks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoadonkhachsan
    ADD CONSTRAINT hoadonkhachsan_mgg_ks_ma_fkey FOREIGN KEY (mgg_ks_ma) REFERENCES public.magiamgiakhachsan(mgg_ks_ma) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: hoadonkhachsan hoadonkhachsan_mgg_san_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoadonkhachsan
    ADD CONSTRAINT hoadonkhachsan_mgg_san_ma_fkey FOREIGN KEY (mgg_san_ma) REFERENCES public.magiamgiasan(mgg_san_ma) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: hoadonkhachsan hoadonkhachsan_pttt_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoadonkhachsan
    ADD CONSTRAINT hoadonkhachsan_pttt_ma_fkey FOREIGN KEY (pttt_ma) REFERENCES public.phuongthucthanhtoan(pttt_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: hoadonkhudulich hoadonkhudulich_kdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoadonkhudulich
    ADD CONSTRAINT hoadonkhudulich_kdl_ma_fkey FOREIGN KEY (kdl_ma) REFERENCES public.khudulich(kdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: hoadonkhudulich hoadonkhudulich_lt_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoadonkhudulich
    ADD CONSTRAINT hoadonkhudulich_lt_ma_fkey FOREIGN KEY (lt_ma) REFERENCES public.lichtrinh(lt_ma) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: hoadonkhudulich hoadonkhudulich_mgg_kdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoadonkhudulich
    ADD CONSTRAINT hoadonkhudulich_mgg_kdl_ma_fkey FOREIGN KEY (mgg_kdl_ma) REFERENCES public.magiamgiakhudulich(mgg_kdl_ma) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: hoadonkhudulich hoadonkhudulich_mgg_san_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoadonkhudulich
    ADD CONSTRAINT hoadonkhudulich_mgg_san_ma_fkey FOREIGN KEY (mgg_san_ma) REFERENCES public.magiamgiasan(mgg_san_ma) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: hoadonkhudulich hoadonkhudulich_pttt_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoadonkhudulich
    ADD CONSTRAINT hoadonkhudulich_pttt_ma_fkey FOREIGN KEY (pttt_ma) REFERENCES public.phuongthucthanhtoan(pttt_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: hoadonnhahang hoadonnhahang_lt_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoadonnhahang
    ADD CONSTRAINT hoadonnhahang_lt_ma_fkey FOREIGN KEY (lt_ma) REFERENCES public.lichtrinh(lt_ma) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: hoadonnhahang hoadonnhahang_mgg_nh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoadonnhahang
    ADD CONSTRAINT hoadonnhahang_mgg_nh_ma_fkey FOREIGN KEY (mgg_nh_ma) REFERENCES public.magiamgianhahang(mgg_nh_ma) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: hoadonnhahang hoadonnhahang_mgg_san_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoadonnhahang
    ADD CONSTRAINT hoadonnhahang_mgg_san_ma_fkey FOREIGN KEY (mgg_san_ma) REFERENCES public.magiamgiasan(mgg_san_ma) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: hoadonnhahang hoadonnhahang_nh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoadonnhahang
    ADD CONSTRAINT hoadonnhahang_nh_ma_fkey FOREIGN KEY (nh_ma) REFERENCES public.nhahang(nh_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: hoadonnhahang hoadonnhahang_pttt_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoadonnhahang
    ADD CONSTRAINT hoadonnhahang_pttt_ma_fkey FOREIGN KEY (pttt_ma) REFERENCES public.phuongthucthanhtoan(pttt_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: hoantien_kdl hoantien_kdl_ycxlsc_kdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoantien_kdl
    ADD CONSTRAINT hoantien_kdl_ycxlsc_kdl_ma_fkey FOREIGN KEY (ycxlsc_kdl_ma) REFERENCES public.yeucauxulysuco_kdl(ycxlsc_kdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: hoantien_ks hoantien_ks_ycxlsc_ks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoantien_ks
    ADD CONSTRAINT hoantien_ks_ycxlsc_ks_ma_fkey FOREIGN KEY (ycxlsc_ks_ma) REFERENCES public.yeucauxulysuco_ks(ycxlsc_ks_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: hoantien_nh hoantien_nh_ycxlsc_nh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hoantien_nh
    ADD CONSTRAINT hoantien_nh_ycxlsc_nh_ma_fkey FOREIGN KEY (ycxlsc_nh_ma) REFERENCES public.yeucauxulysuco_nh(ycxlsc_nh_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: khachhang khachhang_dc_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.khachhang
    ADD CONSTRAINT khachhang_dc_ma_fkey FOREIGN KEY (dc_ma) REFERENCES public.dia_chi(dc_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: khachhang_theodoi_khachsan khachhang_theodoi_khachsan_kh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.khachhang_theodoi_khachsan
    ADD CONSTRAINT khachhang_theodoi_khachsan_kh_ma_fkey FOREIGN KEY (kh_ma) REFERENCES public.khachhang(kh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: khachhang_theodoi_khachsan khachhang_theodoi_khachsan_ks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.khachhang_theodoi_khachsan
    ADD CONSTRAINT khachhang_theodoi_khachsan_ks_ma_fkey FOREIGN KEY (ks_ma) REFERENCES public.khachsan(ks_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: khachhang_theodoi_khudulich khachhang_theodoi_khudulich_kdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.khachhang_theodoi_khudulich
    ADD CONSTRAINT khachhang_theodoi_khudulich_kdl_ma_fkey FOREIGN KEY (kdl_ma) REFERENCES public.khudulich(kdl_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: khachhang_theodoi_khudulich khachhang_theodoi_khudulich_kh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.khachhang_theodoi_khudulich
    ADD CONSTRAINT khachhang_theodoi_khudulich_kh_ma_fkey FOREIGN KEY (kh_ma) REFERENCES public.khachhang(kh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: khachhang_theodoi_nhahang khachhang_theodoi_nhahang_kh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.khachhang_theodoi_nhahang
    ADD CONSTRAINT khachhang_theodoi_nhahang_kh_ma_fkey FOREIGN KEY (kh_ma) REFERENCES public.khachhang(kh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: khachhang_theodoi_nhahang khachhang_theodoi_nhahang_nh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.khachhang_theodoi_nhahang
    ADD CONSTRAINT khachhang_theodoi_nhahang_nh_ma_fkey FOREIGN KEY (nh_ma) REFERENCES public.nhahang(nh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: khachsan khachsan_dc_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.khachsan
    ADD CONSTRAINT khachsan_dc_ma_fkey FOREIGN KEY (dc_ma) REFERENCES public.dia_chi(dc_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: khu khu_ks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.khu
    ADD CONSTRAINT khu_ks_ma_fkey FOREIGN KEY (ks_ma) REFERENCES public.khachsan(ks_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: khudichvu khudichvu_kdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.khudichvu
    ADD CONSTRAINT khudichvu_kdl_ma_fkey FOREIGN KEY (kdl_ma) REFERENCES public.khudulich(kdl_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: khudulich khudulich_dc_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.khudulich
    ADD CONSTRAINT khudulich_dc_ma_fkey FOREIGN KEY (dc_ma) REFERENCES public.dia_chi(dc_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: khudvkdl_co_dichvu khudvkdl_co_dichvu_dvkdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.khudvkdl_co_dichvu
    ADD CONSTRAINT khudvkdl_co_dichvu_dvkdl_ma_fkey FOREIGN KEY (dvkdl_ma) REFERENCES public.dichvu_kdl(dvkdl_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: khudvkdl_co_dichvu khudvkdl_co_dichvu_kdv_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.khudvkdl_co_dichvu
    ADD CONSTRAINT khudvkdl_co_dichvu_kdv_ma_fkey FOREIGN KEY (kdv_ma) REFERENCES public.khudichvu(kdv_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: lichtrinh lichtrinh_kh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lichtrinh
    ADD CONSTRAINT lichtrinh_kh_ma_fkey FOREIGN KEY (kh_ma) REFERENCES public.khachhang(kh_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: magiamgiakhachsan magiamgiakhachsan_ks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.magiamgiakhachsan
    ADD CONSTRAINT magiamgiakhachsan_ks_ma_fkey FOREIGN KEY (ks_ma) REFERENCES public.khachsan(ks_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: magiamgiakhudulich magiamgiakhudulich_kdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.magiamgiakhudulich
    ADD CONSTRAINT magiamgiakhudulich_kdl_ma_fkey FOREIGN KEY (kdl_ma) REFERENCES public.khudulich(kdl_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: magiamgianhahang magiamgianhahang_nh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.magiamgianhahang
    ADD CONSTRAINT magiamgianhahang_nh_ma_fkey FOREIGN KEY (nh_ma) REFERENCES public.nhahang(nh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: magiamgiasan magiamgiasan_stmdtl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.magiamgiasan
    ADD CONSTRAINT magiamgiasan_stmdtl_ma_fkey FOREIGN KEY (stmdtl_ma) REFERENCES public.santhuongmaidientudulich(stmdtl_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: minhchungsuco_kdl minhchungsuco_kdl_ycxlsc_kdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.minhchungsuco_kdl
    ADD CONSTRAINT minhchungsuco_kdl_ycxlsc_kdl_ma_fkey FOREIGN KEY (ycxlsc_kdl_ma) REFERENCES public.yeucauxulysuco_kdl(ycxlsc_kdl_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: minhchungsuco_ks minhchungsuco_ks_ycxlsc_ks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.minhchungsuco_ks
    ADD CONSTRAINT minhchungsuco_ks_ycxlsc_ks_ma_fkey FOREIGN KEY (ycxlsc_ks_ma) REFERENCES public.yeucauxulysuco_ks(ycxlsc_ks_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: minhchungsuco_nh minhchungsuco_nh_ycxlsc_nh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.minhchungsuco_nh
    ADD CONSTRAINT minhchungsuco_nh_ycxlsc_nh_ma_fkey FOREIGN KEY (ycxlsc_nh_ma) REFERENCES public.yeucauxulysuco_nh(ycxlsc_nh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: mon mon_dmm_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.mon
    ADD CONSTRAINT mon_dmm_ma_fkey FOREIGN KEY (dmm_ma) REFERENCES public.danhmucmon(dmm_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: mon mon_lm_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.mon
    ADD CONSTRAINT mon_lm_ma_fkey FOREIGN KEY (lm_ma) REFERENCES public.loaimon(lm_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: mon mon_ndv_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.mon
    ADD CONSTRAINT mon_ndv_ma_fkey FOREIGN KEY (ndv_ma) REFERENCES public.nganhdichvu(ndv_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: nganhdichvu nganhdichvu_ndv_cha_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.nganhdichvu
    ADD CONSTRAINT nganhdichvu_ndv_cha_fkey FOREIGN KEY (ndv_cha) REFERENCES public.nganhdichvu(ndv_ma) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: nhahang nhahang_dc_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.nhahang
    ADD CONSTRAINT nhahang_dc_ma_fkey FOREIGN KEY (dc_ma) REFERENCES public.dia_chi(dc_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: phichieckhausan phichieckhausan_ndv_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.phichieckhausan
    ADD CONSTRAINT phichieckhausan_ndv_ma_fkey FOREIGN KEY (ndv_ma) REFERENCES public.nganhdichvu(ndv_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: phichieckhausan phichieckhausan_stmdtl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.phichieckhausan
    ADD CONSTRAINT phichieckhausan_stmdtl_ma_fkey FOREIGN KEY (stmdtl_ma) REFERENCES public.santhuongmaidientudulich(stmdtl_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: phong phong_dmp_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.phong
    ADD CONSTRAINT phong_dmp_ma_fkey FOREIGN KEY (dmp_ma) REFERENCES public.danhmucphong(dmp_ma) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: phong_khung_gio phong_khung_gio_ks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.phong_khung_gio
    ADD CONSTRAINT phong_khung_gio_ks_ma_fkey FOREIGN KEY (ks_ma) REFERENCES public.khachsan(ks_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: phong phong_lp_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.phong
    ADD CONSTRAINT phong_lp_ma_fkey FOREIGN KEY (lp_ma) REFERENCES public.loaiphong(lp_ma) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: phong phong_ndv_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.phong
    ADD CONSTRAINT phong_ndv_ma_fkey FOREIGN KEY (ndv_ma) REFERENCES public.nganhdichvu(ndv_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: phong phong_tang_stt_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.phong
    ADD CONSTRAINT phong_tang_stt_fkey FOREIGN KEY (tang_stt) REFERENCES public.tang(tang_stt) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: phuphi_hdkdl phuphi_hdkdl_hd_kdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.phuphi_hdkdl
    ADD CONSTRAINT phuphi_hdkdl_hd_kdl_ma_fkey FOREIGN KEY (hd_kdl_ma) REFERENCES public.hoadonkhudulich(hd_kdl_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: phuphi_hdks phuphi_hdks_hdks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.phuphi_hdks
    ADD CONSTRAINT phuphi_hdks_hdks_ma_fkey FOREIGN KEY (hdks_ma) REFERENCES public.hoadonkhachsan(hdks_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: phuphihoadonnhahang phuphihoadonnhahang_hdnh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.phuphihoadonnhahang
    ADD CONSTRAINT phuphihoadonnhahang_hdnh_ma_fkey FOREIGN KEY (hdnh_ma) REFERENCES public.hoadonnhahang(hdnh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: phuphihuydonkdl phuphihuydonkdl_kdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.phuphihuydonkdl
    ADD CONSTRAINT phuphihuydonkdl_kdl_ma_fkey FOREIGN KEY (kdl_ma) REFERENCES public.khudulich(kdl_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: phuphihuydonks phuphihuydonks_ks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.phuphihuydonks
    ADD CONSTRAINT phuphihuydonks_ks_ma_fkey FOREIGN KEY (ks_ma) REFERENCES public.khachsan(ks_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: phuphihuydonnhahang phuphihuydonnhahang_nh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.phuphihuydonnhahang
    ADD CONSTRAINT phuphihuydonnhahang_nh_ma_fkey FOREIGN KEY (nh_ma) REFERENCES public.nhahang(nh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: sanh_hinhanh sanh_hinhanh_sanh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sanh_hinhanh
    ADD CONSTRAINT sanh_hinhanh_sanh_ma_fkey FOREIGN KEY (sanh_ma) REFERENCES public.sanh(sanh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: sanh sanh_ndv_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sanh
    ADD CONSTRAINT sanh_ndv_ma_fkey FOREIGN KEY (ndv_ma) REFERENCES public.nganhdichvu(ndv_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: sanh sanh_tang_stt_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sanh
    ADD CONSTRAINT sanh_tang_stt_fkey FOREIGN KEY (tang_stt) REFERENCES public.tang(tang_stt) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: tang tang_khu_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tang
    ADD CONSTRAINT tang_khu_ma_fkey FOREIGN KEY (khu_ma) REFERENCES public.khu(khu_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: thongbao_kdl thongbao_kdl_kdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.thongbao_kdl
    ADD CONSTRAINT thongbao_kdl_kdl_ma_fkey FOREIGN KEY (kdl_ma) REFERENCES public.khudulich(kdl_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: thongbao_ks thongbao_ks_ks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.thongbao_ks
    ADD CONSTRAINT thongbao_ks_ks_ma_fkey FOREIGN KEY (ks_ma) REFERENCES public.khachsan(ks_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: thongbao_nh thongbao_nh_nh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.thongbao_nh
    ADD CONSTRAINT thongbao_nh_nh_ma_fkey FOREIGN KEY (nh_ma) REFERENCES public.nhahang(nh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: thongtinnhantien_khachhang thongtinnhantien_khachhang_kh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.thongtinnhantien_khachhang
    ADD CONSTRAINT thongtinnhantien_khachhang_kh_ma_fkey FOREIGN KEY (kh_ma) REFERENCES public.khachhang(kh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: thongtinnhantien_khachhang thongtinnhantien_khachhang_nhg_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.thongtinnhantien_khachhang
    ADD CONSTRAINT thongtinnhantien_khachhang_nhg_ma_fkey FOREIGN KEY (nhg_ma) REFERENCES public.nganhang(nhg_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: thongtinnhantien_khachsan thongtinnhantien_khachsan_ks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.thongtinnhantien_khachsan
    ADD CONSTRAINT thongtinnhantien_khachsan_ks_ma_fkey FOREIGN KEY (ks_ma) REFERENCES public.khachsan(ks_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: thongtinnhantien_khachsan thongtinnhantien_khachsan_nhg_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.thongtinnhantien_khachsan
    ADD CONSTRAINT thongtinnhantien_khachsan_nhg_ma_fkey FOREIGN KEY (nhg_ma) REFERENCES public.nganhang(nhg_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: thongtinnhantien_khudulich thongtinnhantien_khudulich_kdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.thongtinnhantien_khudulich
    ADD CONSTRAINT thongtinnhantien_khudulich_kdl_ma_fkey FOREIGN KEY (kdl_ma) REFERENCES public.khudulich(kdl_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: thongtinnhantien_khudulich thongtinnhantien_khudulich_nhg_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.thongtinnhantien_khudulich
    ADD CONSTRAINT thongtinnhantien_khudulich_nhg_ma_fkey FOREIGN KEY (nhg_ma) REFERENCES public.nganhang(nhg_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: thongtinnhantien_nhahang thongtinnhantien_nhahang_nh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.thongtinnhantien_nhahang
    ADD CONSTRAINT thongtinnhantien_nhahang_nh_ma_fkey FOREIGN KEY (nh_ma) REFERENCES public.nhahang(nh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: thongtinnhantien_nhahang thongtinnhantien_nhahang_nhg_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.thongtinnhantien_nhahang
    ADD CONSTRAINT thongtinnhantien_nhahang_nhg_ma_fkey FOREIGN KEY (nhg_ma) REFERENCES public.nganhang(nhg_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: thongtinnhantien_stmdtdl thongtinnhantien_stmdtdl_nhg_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.thongtinnhantien_stmdtdl
    ADD CONSTRAINT thongtinnhantien_stmdtdl_nhg_ma_fkey FOREIGN KEY (nhg_ma) REFERENCES public.nganhang(nhg_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: thongtinnhantien_stmdtdl thongtinnhantien_stmdtdl_stmdtl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.thongtinnhantien_stmdtdl
    ADD CONSTRAINT thongtinnhantien_stmdtdl_stmdtl_ma_fkey FOREIGN KEY (stmdtl_ma) REFERENCES public.santhuongmaidientudulich(stmdtl_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: tiennghi_phong tiennghi_phong_phong_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tiennghi_phong
    ADD CONSTRAINT tiennghi_phong_phong_ma_fkey FOREIGN KEY (phong_ma) REFERENCES public.phong(phong_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: tiennghi_phong tiennghi_phong_tn_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tiennghi_phong
    ADD CONSTRAINT tiennghi_phong_tn_ma_fkey FOREIGN KEY (tn_ma) REFERENCES public.tien_nghi(tn_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: tiennghi_sanh tiennghi_sanh_sanh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tiennghi_sanh
    ADD CONSTRAINT tiennghi_sanh_sanh_ma_fkey FOREIGN KEY (sanh_ma) REFERENCES public.sanh(sanh_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: tiennghi_sanh tiennghi_sanh_tn_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tiennghi_sanh
    ADD CONSTRAINT tiennghi_sanh_tn_ma_fkey FOREIGN KEY (tn_ma) REFERENCES public.tien_nghi(tn_ma) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: xa xa_th_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.xa
    ADD CONSTRAINT xa_th_ma_fkey FOREIGN KEY (th_ma) REFERENCES public.tinh(th_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: yeucauxulysuco_kdl yeucauxulysuco_kdl_hd_kdl_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.yeucauxulysuco_kdl
    ADD CONSTRAINT yeucauxulysuco_kdl_hd_kdl_ma_fkey FOREIGN KEY (hd_kdl_ma) REFERENCES public.hoadonkhudulich(hd_kdl_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: yeucauxulysuco_ks yeucauxulysuco_ks_hdks_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.yeucauxulysuco_ks
    ADD CONSTRAINT yeucauxulysuco_ks_hdks_ma_fkey FOREIGN KEY (hdks_ma) REFERENCES public.hoadonkhachsan(hdks_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: yeucauxulysuco_nh yeucauxulysuco_nh_hdnh_ma_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.yeucauxulysuco_nh
    ADD CONSTRAINT yeucauxulysuco_nh_hdnh_ma_fkey FOREIGN KEY (hdnh_ma) REFERENCES public.hoadonnhahang(hdnh_ma) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- PostgreSQL database dump complete
--

\unrestrict e7HYbhfg5X8RuYPocXqiySJd2tXaNUsmDal8mJmDa8IuIuC3zQkmzAyYjmJepjx

