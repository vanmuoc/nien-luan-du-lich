// src/models/khachhang/datPhongModel.js
const db = require('../../config/db');
const { TEN_DOT_MAC_DINH } = require('../../shared/constants/giaPhong');
const { WHERE_PHONG_CONG_KHAI } = require('../../shared/utils/phongCongKhai');
const { likePattern } = require('../../shared/utils/search');

/**
 * Đơn đặt phòng + dịch vụ (UC-KH-DATPHONG-03, UC-KH-TAIKHOAN-03, UC-KS-DONHANG-01).
 * Chỉ SQL + map row (BE-MD-01); các hàm ghi nhận `client` để service chạy trong một
 * transaction (BE-SV-03).
 */

/** Trạng thái hiển thị của đơn: mốc mới nhất trong `chitiettrangthai_hdks`. */
const LATEST_STATUS_JOIN = `
  LEFT JOIN LATERAL (
    SELECT t.ttd_ma, t.ttd_ten
      FROM chitiettrangthai_hdks ct
      JOIN trangthaidon t ON t.ttd_ma = ct.ttd_ma
     WHERE ct.hdks_ma = h.hdks_ma
     ORDER BY ct.cttt_hdks_thoidiem DESC
     LIMIT 1
  ) tt ON TRUE`;

/** Số phòng / ngày nhận / ngày trả của đơn (một lượt, không N+1). */
const TOM_TAT_PHONG_JOIN = `
  LEFT JOIN LATERAL (
    SELECT COALESCE(SUM(c.cthd_phong_soluong), 0)::int AS so_phong,
           MIN(c.cthd_phong_ngay) AS ngay_nhan,
           MAX(c.cthd_phong_ngay) AS ngay_tra
      FROM chitiethd_phong c
     WHERE c.hdks_ma = h.hdks_ma
  ) tp ON TRUE`;

const COT_DANH_SACH = `
         h.hdks_ma, h.hdks_thoidiemlaphd, h.ks_ma, ks.ks_ten,
         h.hdks_tenkhach, h.hdks_sdt, h.hdks_email, h.hdks_ghichu,
         h.hdks_tongtienphong, h.hdks_tongtiendichvu, h.hdks_tongtienthanhtoan,
         h.hdks_trangthai_tt, h.hdks_hanthanhtoan,
         tt.ttd_ma, tt.ttd_ten,
         tp.so_phong,
         TO_CHAR(tp.ngay_nhan, 'YYYY-MM-DD') AS ngay_nhan,
         TO_CHAR(tp.ngay_tra, 'YYYY-MM-DD') AS ngay_tra`;

/**
 * Dựng `WHERE` cho danh sách đơn. `ownerColumn` chỉ nhận chuỗi hằng nội bộ
 * (`h.kh_ma` hoặc `h.ks_ma`) — không nhận input người dùng, không nối chuỗi SQL từ request.
 */
function buildDanhSachWhere({ ownerColumn, ownerId, ttd, q }) {
  const params = [ownerId];
  const clauses = [`${ownerColumn} = $1`];

  const keyword = likePattern(q);
  if (keyword) {
    params.push(keyword);
    clauses.push(
      `(h.hdks_ma ILIKE $${params.length}
        OR h.hdks_tenkhach ILIKE $${params.length}
        OR h.hdks_sdt ILIKE $${params.length})`
    );
  }

  if (ttd) {
    params.push(ttd);
    clauses.push(`tt.ttd_ma = $${params.length}`);
  }

  return { where: `WHERE ${clauses.join(' AND ')}`, params };
}

const DatPhongModel = {
  /**
   * Phòng được phép đặt: công khai (đại diện/độc lập + đã duyệt) — cùng điều kiện với
   * trang khách (`WHERE_PHONG_CONG_KHAI`) để không đặt được phòng đang ẩn.
   */
  findPhongDeDat: async (phongMa, client = db) => {
    const { rows } = await client.query(
      `SELECT p.phong_ma, p.phong_ten, p.phong_so, p.ndv_ma,
              k.khu_ma, k.ks_ma, ks.ks_ten
         FROM phong p
         JOIN tang t ON t.tang_stt = p.tang_stt
         JOIN khu k ON k.khu_ma = t.khu_ma
         JOIN khachsan ks ON ks.ks_ma = k.ks_ma
        WHERE ${WHERE_PHONG_CONG_KHAI}
          AND p.phong_ma = $1`,
      [phongMa]
    );
    return rows[0] || null;
  },

  /**
   * Các dòng giá `MẶC ĐỊNH` phủ khoảng [tuNgay, denNgay] — nguồn duy nhất của giá khách
   * thấy (cùng bộ lọc với `PhongCongKhaiModel.getGiaMacDinh`), kèm `so_luong` làm trần tồn.
   */
  getGiaTheoKhoang: async (phongMa, tuNgay, denNgay, client = db) => {
    const { rows } = await client.query(
      `SELECT gp_id, kg_ma, gp_giathue, so_luong,
              TO_CHAR(gp_ngaybatdau, 'YYYY-MM-DD') AS ngay_bat_dau,
              TO_CHAR(gp_ngayketthuc, 'YYYY-MM-DD') AS ngay_ket_thuc
         FROM gia_phong
        WHERE phong_ma = $1
          AND gp_ten_dot = $4
          AND gp_giathue > 0
          AND (gp_ngaybatdau IS NULL OR gp_ngaybatdau <= $3)
          AND (gp_ngayketthuc IS NULL OR gp_ngayketthuc >= $2)
        ORDER BY kg_ma ASC, gp_ngaybatdau ASC NULLS FIRST, gp_id ASC
        LIMIT 500`,
      [phongMa, tuNgay, denNgay, TEN_DOT_MAC_DINH]
    );
    return rows;
  },

  /**
   * Khung giờ thuộc đúng khách sạn của phòng (chặn gửi khung giờ của khách sạn khác).
   *
   * Trả kèm `kg_checkin`/`kg_checkout` vì luật "dịch vụ chỉ trong ngày đã thuê phòng"
   * (UC-KH-DATPHONG-03) cần biết khung nào **qua đêm** để mở thêm ngày trả phòng `D+1`.
   */
  getKhungGioCuaKhachSan: async (ksMa, kgMaList, client = db) => {
    if (!kgMaList.length) return [];
    const { rows } = await client.query(
      `SELECT kg_ma, kg_ten, kg_checkin, kg_checkout
         FROM phong_khung_gio
        WHERE ks_ma = $1 AND kg_ma = ANY($2)
        LIMIT 50`,
      [ksMa, kgMaList]
    );
    return rows;
  },

  /**
   * **Toàn bộ** khung giờ của khách sạn kèm giờ nhận/trả — dùng khi gán phòng vật lý cần
   * so giao giờ với các khung giờ đã có dòng gán (TON-08).
   */
  getTatCaKhungGio: async (ksMa, client = db) => {
    const { rows } = await client.query(
      `SELECT kg_ma, kg_ten, kg_checkin, kg_checkout
         FROM phong_khung_gio
        WHERE ks_ma = $1
        ORDER BY kg_checkin NULLS LAST, kg_ma
        LIMIT 50`,
      [ksMa]
    );
    return rows;
  },

  /**
   * Dịch vụ của khu + giá mới nhất đã tới thời điểm + trần suất/ngày.
   * `cap = 0` là dữ liệu cũ ⇒ không giới hạn (không ghi tồn), giống `tonDichVu.js`.
   */
  getDichVuDeDat: async (khuMa, dvksMaList, client = db) => {
    if (!dvksMaList.length) return [];
    const { rows } = await client.query(
      `SELECT v.dvks_ma, v.dvks_ten, v.ndv_ma,
              v.dvks_soluotphucphutoidatrongngay AS cap,
              g.gdv_gia AS gia
         FROM dichvuks v
         JOIN dichvuks_khu dk ON dk.dvks_ma = v.dvks_ma AND dk.khu_ma = $1
         LEFT JOIN LATERAL (
           SELECT g2.gdv_gia
             FROM gia_dich_vu g2
            WHERE g2.dvks_ma = v.dvks_ma
              AND (g2.gdv_thoidiem IS NULL OR g2.gdv_thoidiem <= NOW())
            ORDER BY g2.gdv_thoidiem DESC NULLS LAST, g2.gdv_ma DESC
            LIMIT 1
         ) g ON TRUE
        WHERE v.dvks_ma = ANY($2)
        LIMIT 100`,
      [khuMa, dvksMaList]
    );
    return rows;
  },

  /**
   * Tăng số phòng đã bán của (phòng, khung giờ, ngày) — **chặn bán quá trần ngay trong
   * một câu SQL**. Trả `null`/0 dòng khi vượt trần để service trả `409` và rollback.
   *
   * `INSERT ... SELECT ... WHERE` chặn cả lần chèn đầu (chưa có dòng tồn); `ON CONFLICT
   * ... DO UPDATE ... WHERE` chặn khi đã có dòng. Hai request đồng thời cùng khoá sẽ xếp
   * hàng ở `ON CONFLICT` rồi kiểm lại trên giá trị đã commit ⇒ không bán âm.
   */
  tangTonPhong: async (client, { phongMa, kgMa, ngay, soLuong, tran }) => {
    const { rows } = await client.query(
      `INSERT INTO phong_ton_ngay (phong_ma, kg_ma, ptn_ngay, ptn_daban)
       SELECT $1::varchar, $2::varchar, $3::date, $4::int
        WHERE $4::int <= $5::int
       ON CONFLICT (phong_ma, kg_ma, ptn_ngay) DO UPDATE
          SET ptn_daban = phong_ton_ngay.ptn_daban + EXCLUDED.ptn_daban,
              ptn_capnhat = now()
        WHERE phong_ton_ngay.ptn_daban + EXCLUDED.ptn_daban <= $5::int
       RETURNING ptn_daban`,
      [phongMa, kgMa, ngay, soLuong, tran]
    );
    return rows[0] || null;
  },

  /**
   * Trừ số suất còn lại của (dịch vụ, ngày). `dichvutonngay` lưu **số còn lại** nên khi
   * chưa có dòng thì chèn `cap - soLuong`; đã có dòng thì trừ tiếp, chỉ khi đủ suất.
   */
  truTonDichVu: async (client, { dvksMa, ngay, soLuong, cap }) => {
    const { rows } = await client.query(
      `INSERT INTO dichvutonngay (dvks_ma, dvtn_ngay, dvtn_conlai)
       SELECT $1::varchar, $2::date, $3::int - $4::int
        WHERE $4::int <= $3::int
       ON CONFLICT (dvks_ma, dvtn_ngay) DO UPDATE
          SET dvtn_conlai = dichvutonngay.dvtn_conlai - $4::int
        WHERE dichvutonngay.dvtn_conlai >= $4::int
       RETURNING dvtn_conlai`,
      [dvksMa, ngay, cap, soLuong]
    );
    return rows[0] || null;
  },

  /**
   * Hoá đơn: người đặt là tài khoản khách + snapshot liên hệ tại thời điểm đặt.
   *
   * `hdks_hanthanhtoan` đặt **ngay khi tạo đơn** (`giuChoPhut` phút) để đơn không có
   * giao dịch QR cũng bị quét huỷ đúng hạn (UC-KH-THANHTOAN-01).
   */
  insertHoaDon: async (client, data) => {
    const { rows } = await client.query(
      `INSERT INTO hoadonkhachsan
         (hdks_ma, ks_ma, kh_ma, pttt_ma,
          hdks_tenkhach, hdks_sdt, hdks_email, hdks_ghichu,
          hdks_tongtienphong, hdks_tongtiendichvu, hdks_tongtienthanhtoan,
          hdks_phisan, hdks_hanthanhtoan)
       VALUES ($1, $2, $3, NULL, $4, $5, $6, $7, $8, $9, $10, $11,
               now() + make_interval(mins => $12))
       RETURNING hdks_ma, hdks_thoidiemlaphd`,
      [
        data.hdks_ma,
        data.ks_ma,
        data.kh_ma,
        data.ten_khach,
        data.sdt,
        data.email,
        data.ghi_chu,
        data.tong_tien_phong,
        data.tong_tien_dich_vu,
        data.tong_tien_thanh_toan,
        data.phi_san,
        data.giu_cho_phut,
      ]
    );
    return rows[0];
  },

  insertChiTietPhong: async (client, data) => {
    await client.query(
      `INSERT INTO chitiethd_phong
         (hdks_ma, phong_ma, kg_ma, cthd_phong_ngay, cthd_phong_soluong,
          cthd_phong_dongia, cthd_phong_giathue, phong_thanhtien, phong_ghichu)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NULL)`,
      [
        data.hdks_ma,
        data.phong_ma,
        data.kg_ma,
        data.ngay,
        data.so_luong,
        data.dongia,
        data.giathue,
        data.thanh_tien,
      ]
    );
  },

  insertChiTietDichVu: async (client, data) => {
    await client.query(
      `INSERT INTO chitiethd_dvks
         (hdks_ma, dvks_ma, cthd_dvks_ngay, cthd_dvks_soluong,
          cthd_dvks_dongia, cthd_dvks_giathue, cthd_dvks_thanhtien, cthd_dvks_mota)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NULL)`,
      [
        data.hdks_ma,
        data.dvks_ma,
        data.ngay,
        data.so_luong,
        data.dongia,
        data.giathue,
        data.thanh_tien,
      ]
    );
  },

  /** Mốc trạng thái đầu tiên của đơn (`TTD01 = Đã đặt`). */
  insertTrangThai: async (client, { hdksMa, ttdMa, ghiChu }) => {
    await client.query(
      `INSERT INTO chitiettrangthai_hdks (hdks_ma, ttd_ma, cttt_hdks_thoidiem, cttt_hdks_ghichu)
       VALUES ($1, $2, now(), $3)`,
      [hdksMa, ttdMa, ghiChu]
    );
  },

  /** Đơn của một khách, mới nhất trước (index `idx_hdks_kh`). */
  listDon: async ({ khMa, ksMa, limit, offset, ttd, q }) => {
    const ownerColumn = khMa ? 'h.kh_ma' : 'h.ks_ma';
    const { where, params } = buildDanhSachWhere({
      ownerColumn,
      ownerId: khMa || ksMa,
      ttd,
      q,
    });

    const { rows } = await db.query(
      `SELECT ${COT_DANH_SACH}
         FROM hoadonkhachsan h
         JOIN khachsan ks ON ks.ks_ma = h.ks_ma
         ${LATEST_STATUS_JOIN}
         ${TOM_TAT_PHONG_JOIN}
         ${where}
        ORDER BY h.hdks_thoidiemlaphd DESC, h.hdks_ma DESC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    );
    return rows;
  },

  countDon: async ({ khMa, ksMa, ttd, q }) => {
    const ownerColumn = khMa ? 'h.kh_ma' : 'h.ks_ma';
    const { where, params } = buildDanhSachWhere({
      ownerColumn,
      ownerId: khMa || ksMa,
      ttd,
      q,
    });

    const { rows } = await db.query(
      `SELECT COUNT(*)::int AS total
         FROM hoadonkhachsan h
         ${LATEST_STATUS_JOIN}
         ${where}`,
      params
    );
    return rows[0].total;
  },

  /** Đầu đơn: người đặt, khách sạn, tiền, trạng thái hiện tại, trạng thái tiền. */
  getDauDon: async (hdksMa) => {
    const { rows } = await db.query(
      `SELECT h.hdks_ma, h.hdks_thoidiemlaphd, h.ks_ma, ks.ks_ten,
              h.kh_ma, h.hdks_tenkhach, h.hdks_sdt, h.hdks_email, h.hdks_ghichu,
              h.hdks_tongtienphong, h.hdks_tongtiendichvu, h.hdks_tongtienthanhtoan,
              h.hdks_phisan, h.hdks_trangthai_tt, h.hdks_hanthanhtoan,
              tt.ttd_ma, tt.ttd_ten
         FROM hoadonkhachsan h
         JOIN khachsan ks ON ks.ks_ma = h.ks_ma
         ${LATEST_STATUS_JOIN}
        WHERE h.hdks_ma = $1`,
      [hdksMa]
    );
    return rows[0] || null;
  },

  /**
   * Chi tiết một đơn: đầu đơn + dòng phòng + dòng dịch vụ + lịch sử trạng thái.
   * Bốn truy vấn song song sau khi biết đơn tồn tại; `null` khi mã đơn không có.
   */
  getChiTietDayDu: async (hdksMa) => {
    const dau = await DatPhongModel.getDauDon(hdksMa);
    if (!dau) return null;

    const [phongRows, dvRows, lichSu] = await Promise.all([
      DatPhongModel.getChiTietPhong(hdksMa),
      DatPhongModel.getChiTietDichVu(hdksMa),
      DatPhongModel.getLichSuTrangThai(hdksMa),
    ]);

    return { dau, phongRows, dvRows, lichSu };
  },

  getChiTietPhong: async (hdksMa) => {
    const { rows } = await db.query(
      `SELECT c.phong_ma, p.phong_ten, p.phong_so,
              c.kg_ma, kg.kg_ten,
              TO_CHAR(c.cthd_phong_ngay, 'YYYY-MM-DD') AS ngay,
              c.cthd_phong_soluong AS so_luong,
              c.cthd_phong_dongia AS dongia,
              c.cthd_phong_giathue AS giathue,
              c.phong_thanhtien AS thanh_tien
         FROM chitiethd_phong c
         JOIN phong p ON p.phong_ma = c.phong_ma
         JOIN phong_khung_gio kg ON kg.kg_ma = c.kg_ma
        WHERE c.hdks_ma = $1
        ORDER BY c.cthd_phong_ngay ASC, kg.kg_checkin ASC, c.phong_ma ASC
        LIMIT 500`,
      [hdksMa]
    );
    return rows;
  },

  getChiTietDichVu: async (hdksMa) => {
    const { rows } = await db.query(
      `SELECT c.dvks_ma, v.dvks_ten,
              TO_CHAR(c.cthd_dvks_ngay, 'YYYY-MM-DD') AS ngay,
              c.cthd_dvks_soluong AS so_luong,
              c.cthd_dvks_dongia AS dongia,
              c.cthd_dvks_giathue AS giathue,
              c.cthd_dvks_thanhtien AS thanh_tien
         FROM chitiethd_dvks c
         JOIN dichvuks v ON v.dvks_ma = c.dvks_ma
        WHERE c.hdks_ma = $1
        ORDER BY c.cthd_dvks_ngay ASC, v.dvks_ten ASC, c.dvks_ma ASC
        LIMIT 500`,
      [hdksMa]
    );
    return rows;
  },

  getLichSuTrangThai: async (hdksMa) => {
    const { rows } = await db.query(
      `SELECT ct.ttd_ma, t.ttd_ten,
              ct.cttt_hdks_thoidiem AS thoidiem,
              ct.cttt_hdks_ghichu AS ghi_chu
         FROM chitiettrangthai_hdks ct
         JOIN trangthaidon t ON t.ttd_ma = ct.ttd_ma
        WHERE ct.hdks_ma = $1
        ORDER BY ct.cttt_hdks_thoidiem ASC
        LIMIT 50`,
      [hdksMa]
    );
    return rows;
  },
};

module.exports = DatPhongModel;
