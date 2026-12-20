// src/models/shared/thanhToanModel.js
const db = require('../../config/db');
const PhongDaDatModel = require('./phongDaDatModel');
const { SO_NGAY_HAN_PHI_SAN } = require('../../shared/constants/phiSan');
const {
  TTD_DA_DAT,
  TTD_HOAN_THANH,
  GHI_CHU_HE_THONG_TTD03,
  TT_DA_THANH_TOAN,
} = require('../../shared/constants/thanhToan');

/**
 * Giao dịch QR của đơn đặt phòng (`thanhtoan_hdks`) + nhật ký webhook
 * (`webhook_sepay_log`), dùng chung cho màn khách và webhook SePay.
 *
 * Sổ `lan_thanh_toan` (mã `TT`, trạng thái, tiền về muộn) nằm ở `lanThanhToanModel.js`.
 * Chỉ SQL + map row (BE-MD-01); hàm ghi nhận `client` để service chạy trong transaction.
 */

const TRANG_THAI_HUY = 'TTD02';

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
  /**
   * Khoá đơn của **chính** khách đang đăng nhập và trả kèm hạn giữ chỗ còn lại.
   * `FOR UPDATE OF h`: hai request tạo QR/huỷ đồng thời xếp hàng, không sinh 2 giao dịch.
   *
   * @returns {Promise<{hdks_ma:string, ks_ma:string, so_tien:string, hdks_trangthai_tt:string,
   *   hdks_hanthanhtoan:Date|null, qua_han:boolean, ttd_ma:string|null}|null>}
   */
  khoaDonCuaKhach: async (client, hdksMa, khMa, giuChoPhut) => {
    const { rows } = await client.query(
      `SELECT h.hdks_ma, h.ks_ma, h.kh_ma, h.pttt_ma,
              h.hdks_tongtienthanhtoan AS so_tien,
              h.hdks_tenkhach, h.hdks_sdt,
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

  /**
   * Khoá đơn theo mã (không kiểm khách) — webhook dùng để đọc trạng thái đơn tạm.
   * Luôn gọi **sau** khi đã khoá dòng sổ: sweep và webhook cùng thứ tự khoá sổ → đơn.
   */
  khoaDonTheoMa: async (client, hdksMa) => {
    const { rows } = await client.query(
      `SELECT h.hdks_ma, h.ks_ma, h.kh_ma,
              h.hdks_tongtienthanhtoan AS so_tien,
              h.hdks_trangthai_tt, h.hdks_hanthanhtoan
         FROM hoadonkhachsan h
        WHERE h.hdks_ma = $1
        FOR UPDATE OF h`,
      [hdksMa]
    );
    return rows[0] || null;
  },

  /**
   * Đơn có tồn tại hay không (không kiểm quyền). Dùng để phân biệt "đơn của khách khác"
   * (⇒ `404`, không lộ dữ liệu) với "đơn đã bị xoá" (⇒ huỷ idempotent) khi mã `HD` được
   * cấp lại sau khi đơn cũ bị xoá (`TT-04`).
   */
  tonTaiDon: async (hdksMa, client = db) => {
    const { rows } = await client.query(
      `SELECT 1 FROM hoadonkhachsan WHERE hdks_ma = $1`,
      [hdksMa]
    );
    return rows.length > 0;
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

  /**
   * Tạo giao dịch QR. `tt_hethanluc` = **đúng** hạn của dòng sổ (`ltt_han`) để hai nơi
   * không lệch một giây (`TT-02`).
   *
   * Ép kiểu tường minh `$2::varchar(10)`: cùng một tham số vừa nằm ở `VALUES`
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
         $8::timestamp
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
        data.tt_hethanluc,
      ]
    );
    return rows[0];
  },

  /** Đồng bộ hạn giữ chỗ của đơn theo hạn của dòng sổ vừa cấp. */
  dongBoHanDon: async (client, { hdksMa, lttHan }) => {
    await client.query(
      `UPDATE hoadonkhachsan SET hdks_hanthanhtoan = $2 WHERE hdks_ma = $1`,
      [hdksMa, lttHan]
    );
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

  /**
   * Xoá **cứng** đơn tạm chưa thanh toán (`TT-04`, `TT-05`, `TT-13`).
   *
   * Điều kiện `hdks_trangthai_tt = 'CHUA_THANH_TOAN'` là chốt an toàn: nếu webhook vừa
   * ghi nhận thanh toán trước khi sweep kịp xoá thì câu này không xoá gì (`rowCount = 0`).
   * Bảng con của `hoadonkhachsan` đều `ON DELETE CASCADE`; riêng `yeucauxulysuco_ks` là
   * `RESTRICT` nên service phải bắt `23503` ⇒ `409` (đơn đã phát sinh dữ liệu liên quan).
   *
   * @returns {Promise<number>} số đơn đã xoá
   */
  xoaDonTam: async (client, hdksMa) => {
    const { rowCount } = await client.query(
      `DELETE FROM hoadonkhachsan
        WHERE hdks_ma = $1 AND hdks_trangthai_tt = 'CHUA_THANH_TOAN'`,
      [hdksMa]
    );
    return rowCount;
  },

  /**
   * Hoàn tồn phòng đã trừ của đơn **và** nhả phòng vật lý đã gán (`TON-09`).
   * Số lượng tính từ bảng chi tiết nên dùng lại được cho cả luồng huỷ đơn sau này.
   *
   * Xoá dòng `phong_da_dat` trong **cùng** transaction hoàn `phong_ton_ngay`: huỷ đơn,
   * quá hạn 2 phút, hoàn tiền đều đi qua đây nên không còn đơn nào giữ ô ảo.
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

  /**
   * Đơn **đã thanh toán**, còn hiệu lực, đã **qua ngày sử dụng** mà chưa trả suất nào ⇒ ghi
   * mốc `TTD03 Hoàn thành` (`DH-04`). Chạy "lazy" trên đường đọc (`quetDonQuaHan`), không có
   * tiến trình nền (`TT-05`).
   *
   * Ba điều kiện bắt buộc:
   * 1. Trạng thái mới nhất **khác** `TTD02` (đơn đã huỷ không bao giờ hoàn thành).
   * 2. Đơn **có** suất phòng (`phong_da_dat`) — đơn chỉ có dịch vụ không tồn tại theo luật
   *    đặt phòng hiện hành, vẫn kiểm để SQL không ghi rác.
   * 3. `MAX(cthd_phong_ngay) < CURRENT_DATE` — cùng mốc "ngày đã qua" của `DG-01b`, nên
   *    nhãn hoàn thành và điều kiện đánh giá không lệch nhau.
   *
   * Idempotent: `NOT EXISTS` mốc `TTD03` của chính đơn; `EXISTS trangthaidon` để không ghi khi
   * danh mục bị xoá. Nhánh "đã trả đủ suất" do `checkinKSService.checkout` lo (`DH-03`).
   *
   * @returns {Promise<number>} số đơn vừa được ghi mốc
   */
  danhDauHoanThanhQuaNgay: async () => {
    const { rowCount } = await db.query(
      `INSERT INTO chitiettrangthai_hdks (hdks_ma, ttd_ma, cttt_hdks_thoidiem, cttt_hdks_ghichu)
       SELECT h.hdks_ma, '${TTD_HOAN_THANH}', now(), '${GHI_CHU_HE_THONG_TTD03} đã qua ngày sử dụng'
         FROM hoadonkhachsan h
        WHERE h.hdks_trangthai_tt = '${TT_DA_THANH_TOAN}'
          AND COALESCE((
                SELECT ct.ttd_ma
                  FROM chitiettrangthai_hdks ct
                 WHERE ct.hdks_ma = h.hdks_ma
                 ORDER BY ct.cttt_hdks_thoidiem DESC, ct.ttd_ma DESC
                 LIMIT 1
              ), '${TTD_DA_DAT}') <> '${TRANG_THAI_HUY}'
          AND EXISTS (SELECT 1 FROM phong_da_dat d WHERE d.hdks_ma = h.hdks_ma)
          AND (SELECT MAX(c.cthd_phong_ngay)
                 FROM chitiethd_phong c
                WHERE c.hdks_ma = h.hdks_ma) < CURRENT_DATE
          AND NOT EXISTS (SELECT 1 FROM chitiettrangthai_hdks x
                           WHERE x.hdks_ma = h.hdks_ma AND x.ttd_ma = '${TTD_HOAN_THANH}')
          AND EXISTS (SELECT 1 FROM trangthaidon t WHERE t.ttd_ma = '${TTD_HOAN_THANH}')`
    );
    return rowCount;
  },
};

module.exports = ThanhToanModel;
