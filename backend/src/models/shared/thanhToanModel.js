// src/models/shared/thanhToanModel.js
const db = require('../../config/db');
const PhongDaDatModel = require('./phongDaDatModel');
const { SO_NGAY_HAN_PHI_SAN } = require('../../shared/constants/phiSan');

/**
 * Giao dịch thanh toán QR của đơn đặt phòng (`thanhtoan_hdks`) + nhật ký webhook
 * (`webhook_sepay_log`), dùng chung cho màn khách và webhook SePay.
 * Chỉ SQL + map row (BE-MD-01); hàm ghi nhận `client` để service chạy trong transaction.
 */

const TRANG_THAI_HUY = 'TTD02';

const COT_THANH_TOAN = `
  p.tt_ma, p.hdks_ma, p.ks_ma, p.tt_nhg_ma, p.tt_sotaikhoan, p.tt_pttt_ma,
  p.tt_sotien, p.tt_noidung, p.tt_trangthai, p.tt_hethanluc, p.tt_thoidiemtt,
  p.tt_ma_giaodich, p.tt_congtt, p.tt_taoluc,
  n.nhg_ten, n.nhg_bin, t.ttnt_ks_chutaikhoan`;

/** Ghép tên ngân hàng + chủ tài khoản để FE hiện được "chuyển tới ai, ngân hàng nào". */
const JOIN_THANH_TOAN = `
  FROM thanhtoan_hdks p
  LEFT JOIN nganhang n ON n.nhg_ma = p.tt_nhg_ma
  LEFT JOIN thongtinnhantien_khachsan t
         ON t.ks_ma = p.ks_ma AND t.nhg_ma = p.tt_nhg_ma`;

/** Trạng thái đơn hiện tại (mốc mới nhất) — cùng biểu thức với `datPhongModel`. */
const LATEST_STATUS = `
  LEFT JOIN LATERAL (
    SELECT t.ttd_ma, t.ttd_ten
      FROM chitiettrangthai_hdks ct
      JOIN trangthaidon t ON t.ttd_ma = ct.ttd_ma
     WHERE ct.hdks_ma = h.hdks_ma
     ORDER BY ct.cttt_hdks_thoidiem DESC
     LIMIT 1
  ) tt ON TRUE`;

const ThanhToanModel = {
  /** Giao dịch mới nhất của đơn (kèm ngân hàng + chủ tài khoản). */
  getMoiNhatCuaDon: async (hdksMa, client = db) => {
    const { rows } = await client.query(
      `SELECT ${COT_THANH_TOAN} ${JOIN_THANH_TOAN}
        WHERE p.hdks_ma = $1
        ORDER BY p.tt_taoluc DESC, p.tt_ma DESC
        LIMIT 1`,
      [hdksMa]
    );
    return rows[0] || null;
  },

  /**
   * Khoá đơn của **chính** khách đang đăng nhập và trả kèm hạn giữ chỗ còn lại.
   * `FOR UPDATE OF h`: hai request tạo QR đồng thời xếp hàng, không sinh 2 giao dịch.
   *
   * @returns {Promise<{hdks_ma:string, ks_ma:string, so_tien:string, hdks_trangthai_tt:string,
   *   hdks_hanthanhtoan:Date|null, qua_han:boolean, ttd_ma:string|null}|null>}
   */
  khoaDonCuaKhach: async (client, hdksMa, khMa, giuChoPhut) => {
    const { rows } = await client.query(
      `SELECT h.hdks_ma, h.ks_ma, h.kh_ma, h.pttt_ma,
              h.hdks_tongtienthanhtoan AS so_tien,
              h.hdks_trangthai_tt, h.hdks_hanthanhtoan,
              tt.ttd_ma, tt.ttd_ten,
              (LEAST(
                 COALESCE(h.hdks_hanthanhtoan, now() + make_interval(mins => $3)),
                 now() + make_interval(mins => $3)
               ) <= now()) AS qua_han
         FROM hoadonkhachsan h
         ${LATEST_STATUS}
        WHERE h.hdks_ma = $1 AND h.kh_ma = $2
        FOR UPDATE OF h`,
      [hdksMa, khMa, giuChoPhut]
    );
    return rows[0] || null;
  },

  /** Đọc đơn để kiểm quyền xem thanh toán (không khoá). */
  getDonCuaKhach: async (hdksMa, khMa, client = db) => {
    const { rows } = await client.query(
      `SELECT h.hdks_ma, h.ks_ma, h.kh_ma, h.hdks_tongtienthanhtoan AS so_tien,
              h.hdks_trangthai_tt, h.hdks_hanthanhtoan, tt.ttd_ma, tt.ttd_ten
         FROM hoadonkhachsan h
         ${LATEST_STATUS}
        WHERE h.hdks_ma = $1 AND h.kh_ma = $2`,
      [hdksMa, khMa]
    );
    return rows[0] || null;
  },

  /** Trạng thái đơn hiện tại (mốc mới nhất) — webhook cần biết đơn đã bị huỷ chưa. */
  getTrangThaiHienTai: async (client, hdksMa) => {
    const { rows } = await client.query(
      `SELECT tt.ttd_ma, tt.ttd_ten
         FROM hoadonkhachsan h
         ${LATEST_STATUS}
        WHERE h.hdks_ma = $1`,
      [hdksMa]
    );
    return rows[0] || null;
  },

  /**
   * Tạo giao dịch QR. Hạn thanh toán = min(hạn còn lại của đơn, now() + `giuChoPhut`)
   * — tính trong SQL để không lệch múi giờ giữa Node và PostgreSQL.
   *
   * Ép kiểu tường minh `$2::varchar`, `$8::int`: cùng một tham số vừa nằm ở `VALUES`
   * (suy ra `varchar(10)` theo cột đích) vừa so sánh trong subquery (suy ra `varchar`
   * không độ dài) ⇒ PostgreSQL báo `42P08 inconsistent types deduced for parameter`.
   */
  insert: async (client, data) => {
    const { rows } = await client.query(
      `INSERT INTO thanhtoan_hdks
         (tt_ma, hdks_ma, ks_ma, tt_nhg_ma, tt_sotaikhoan, tt_pttt_ma,
          tt_sotien, tt_noidung, tt_hethanluc)
       VALUES (
         $1, $2::varchar(10), $3, $4, $5, $6,
         (SELECT hdks_tongtienthanhtoan FROM hoadonkhachsan WHERE hdks_ma = $2::varchar(10)),
         $7,
         LEAST(
           COALESCE(
             (SELECT hdks_hanthanhtoan FROM hoadonkhachsan WHERE hdks_ma = $2::varchar(10)),
             now() + make_interval(mins => $8::int)
           ),
           now() + make_interval(mins => $8::int)
         )
       )
       RETURNING tt_ma, tt_hethanluc, tt_sotien, tt_noidung, tt_trangthai`,
      [
        data.tt_ma,
        data.hdks_ma,
        data.ks_ma,
        data.tt_nhg_ma,
        data.tt_sotaikhoan,
        data.tt_pttt_ma,
        data.tt_noidung,
        data.giuChoPhut,
      ]
    );
    return rows[0];
  },

  /** Đồng bộ hạn giữ chỗ của đơn theo hạn của giao dịch vừa tạo. */
  dongBoHanDon: async (client, { hdksMa, ttMa }) => {
    await client.query(
      `UPDATE hoadonkhachsan
          SET hdks_hanthanhtoan = (SELECT tt_hethanluc FROM thanhtoan_hdks WHERE tt_ma = $2)
        WHERE hdks_ma = $1`,
      [hdksMa, ttMa]
    );
  },

  /** Giao dịch còn hiệu lực của đơn (dùng để trả lại QR cũ thay vì tạo mới). */
  getChoThanhToan: async (hdksMa, client = db) => {
    const { rows } = await client.query(
      `SELECT ${COT_THANH_TOAN} ${JOIN_THANH_TOAN}
        WHERE p.hdks_ma = $1
          AND p.tt_trangthai = 'CHO_THANH_TOAN'
          AND p.tt_hethanluc > now()
        ORDER BY p.tt_taoluc DESC
        LIMIT 1`,
      [hdksMa]
    );
    return rows[0] || null;
  },

  /**
   * Khoá giao dịch theo mã thanh toán để xử lý webhook (chống xử lý lặp song song).
   */
  khoaTheoMa: async (client, ttMa) => {
    const { rows } = await client.query(
      `SELECT ${COT_THANH_TOAN} ${JOIN_THANH_TOAN}
        WHERE p.tt_ma = $1
        FOR UPDATE OF p`,
      [ttMa]
    );
    return rows[0] || null;
  },

  capNhatDaThanhToan: async (client, { ttMa, maGiaodich, raw }) => {
    await client.query(
      `UPDATE thanhtoan_hdks
          SET tt_trangthai = 'DA_THANH_TOAN',
              tt_thoidiemtt = now(),
              tt_ma_giaodich = $2,
              tt_congtt = 'SEPAY',
              tt_raw = $3
        WHERE tt_ma = $1`,
      [ttMa, maGiaodich, raw ?? null]
    );
  },

  /**
   * Ghi nhận tiền đã về trên đơn (tách khỏi trạng thái đơn — xem UC §3).
   *
   * Kèm **hạn trả phí sàn** của đơn: hôm nay + 15 ngày (`PHISAN-01`) — mốc là lúc khách
   * trả tiền, không phải lúc lập hóa đơn (đơn đặt trước trả sớm vẫn còn đủ 15 ngày).
   */
  capNhatDonDaThanhToan: async (client, { hdksMa, ptttMa }) => {
    await client.query(
      `UPDATE hoadonkhachsan
          SET hdks_trangthai_tt = 'DA_THANH_TOAN',
              pttt_ma = $2,
              hdks_hanthanhtoan = NULL,
              hdks_phisan_han = current_date + $3::int
        WHERE hdks_ma = $1`,
      [hdksMa, ptttMa, SO_NGAY_HAN_PHI_SAN]
    );
  },

  /** Đơn chưa thanh toán quá hạn giữ chỗ và chưa bị huỷ. */
  layDonQuaHan: async (client, limit) => {
    const { rows } = await client.query(
      `SELECT h.hdks_ma
         FROM hoadonkhachsan h
        WHERE h.hdks_trangthai_tt = 'CHUA_THANH_TOAN'
          AND h.hdks_hanthanhtoan IS NOT NULL
          AND h.hdks_hanthanhtoan < now()
          AND NOT EXISTS (
            SELECT 1 FROM chitiettrangthai_hdks c
             WHERE c.hdks_ma = h.hdks_ma AND c.ttd_ma = $2
          )
        ORDER BY h.hdks_hanthanhtoan ASC
        LIMIT $1
        FOR UPDATE OF h SKIP LOCKED`,
      [limit, TRANG_THAI_HUY]
    );
    return rows.map((row) => row.hdks_ma);
  },

  /**
   * Hoàn tồn phòng đã trừ của đơn **và** nhả phòng vật lý đã gán (TON-09).
   * Số lượng tính từ bảng chi tiết nên dùng lại được cho cả luồng huỷ đơn sau này.
   *
   * Xoá dòng `phong_da_dat` trong **cùng** transaction hoàn `phong_ton_ngay`: huỷ đơn,
   * quá hạn 15 phút, hoàn tiền đều đi qua đây nên không còn đơn nào giữ ô ảo.
   */
  hoanTonPhong: async (client, hdksMa) => {
    await client.query(
      `UPDATE phong_ton_ngay t
          SET ptn_daban = GREATEST(t.ptn_daban - d.sl, 0),
              ptn_capnhat = now()
         FROM (
           SELECT phong_ma, kg_ma, cthd_phong_ngay AS ngay,
                  SUM(cthd_phong_soluong) AS sl
             FROM chitiethd_phong
            WHERE hdks_ma = $1
            GROUP BY 1, 2, 3
         ) d
        WHERE t.phong_ma = d.phong_ma
          AND t.kg_ma = d.kg_ma
          AND t.ptn_ngay = d.ngay`,
      [hdksMa]
    );

    await PhongDaDatModel.xoaTheoDon(client, hdksMa);
  },

  hoanTonDichVu: async (client, hdksMa) => {
    await client.query(
      `UPDATE dichvutonngay t
          SET dvtn_conlai = t.dvtn_conlai + d.sl
         FROM (
           SELECT dvks_ma, cthd_dvks_ngay AS ngay, SUM(cthd_dvks_soluong) AS sl
             FROM chitiethd_dvks
            WHERE hdks_ma = $1
            GROUP BY 1, 2
         ) d
        WHERE t.dvks_ma = d.dvks_ma
          AND t.dvtn_ngay = d.ngay`,
      [hdksMa]
    );
  },

  ghiHuyDon: async (client, { hdksMa, ghiChu }) => {
    await client.query(
      `INSERT INTO chitiettrangthai_hdks
         (hdks_ma, ttd_ma, cttt_hdks_thoidiem, cttt_hdks_ghichu)
       VALUES ($1, $2, now(), $3)`,
      [hdksMa, TRANG_THAI_HUY, ghiChu]
    );
  },

  danhDauHetHan: async (client, hdksMa) => {
    await client.query(
      `UPDATE thanhtoan_hdks
          SET tt_trangthai = 'HET_HAN'
        WHERE hdks_ma = $1 AND tt_trangthai = 'CHO_THANH_TOAN'`,
      [hdksMa]
    );
  },

  /**
   * Khách chủ động huỷ đơn khi chưa trả tiền ⇒ giao dịch QR còn treo chuyển `HUY`
   * (khác `HET_HAN` của luồng quá hạn, để phân biệt khi đối soát).
   */
  danhDauHuyGiaoDich: async (client, hdksMa) => {
    await client.query(
      `UPDATE thanhtoan_hdks
          SET tt_trangthai = 'HUY'
        WHERE hdks_ma = $1 AND tt_trangthai = 'CHO_THANH_TOAN'`,
      [hdksMa]
    );
  },

  /**
   * Nhật ký webhook: `whl_sepay_id` UNIQUE là khoá chống xử lý trùng.
   *
   * `whl_stmdtl_ma` chỉ tồn tại **sau** migration `017`: chỉ ghi khi biết mã sàn, nhờ
   * vậy luồng khách trả tiền cho khách sạn vẫn chạy được trên CSDL chưa migrate.
   */
  insertLog: async (client, data) => {
    if (data.whl_stmdtl_ma) {
      const { rows } = await client.query(
        `INSERT INTO webhook_sepay_log
           (whl_sepay_id, whl_ks_ma, whl_stmdtl_ma, whl_nhg_ma, whl_noidung, whl_sotien,
            whl_ketqua, whl_body)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING whl_id`,
        [
          data.whl_sepay_id,
          data.whl_ks_ma,
          data.whl_stmdtl_ma,
          data.whl_nhg_ma,
          data.whl_noidung,
          data.whl_sotien,
          data.whl_ketqua,
          data.whl_body,
        ]
      );
      return rows[0];
    }

    const { rows } = await client.query(
      `INSERT INTO webhook_sepay_log
         (whl_sepay_id, whl_ks_ma, whl_nhg_ma, whl_noidung, whl_sotien, whl_ketqua, whl_body)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING whl_id`,
      [
        data.whl_sepay_id,
        data.whl_ks_ma,
        data.whl_nhg_ma,
        data.whl_noidung,
        data.whl_sotien,
        data.whl_ketqua,
        data.whl_body,
      ]
    );
    return rows[0];
  },

  /** Trả khoá chống trùng để SePay gửi lại còn xử lý được sau lỗi hệ thống. */
  boKhoaChongTrung: async (client, whlId) => {
    await client.query(`UPDATE webhook_sepay_log SET whl_sepay_id = NULL WHERE whl_id = $1`, [
      whlId,
    ]);
  },

  /**
   * Dòng log của một giao dịch SePay (theo `whl_sepay_id`).
   *
   * Dùng khi insert bị `23505`: kết quả lần trước quyết định **bỏ qua** hay **xử lý lại**
   * (`nenXuLyLai`) — giao dịch phí sàn về lúc webhook còn trỏ nhầm URL vẫn tất toán được
   * khi SePay gửi lại.
   */
  getLogTheoSePayId: async (client, sepayId) => {
    const { rows } = await client.query(
      `SELECT whl_id, whl_ketqua, whl_ks_ma, whl_stmdtl_ma
         FROM webhook_sepay_log
        WHERE whl_sepay_id = $1
        ORDER BY whl_id DESC
        LIMIT 1`,
      [sepayId]
    );
    return rows[0] || null;
  },

  capNhatKetQuaLog: async (client, { whlId, ketqua }) => {
    await client.query(`UPDATE webhook_sepay_log SET whl_ketqua = $2 WHERE whl_id = $1`, [
      whlId,
      ketqua,
    ]);
  },
};

module.exports = ThanhToanModel;
