// src/services/khachsan/chuyenTienTreKSService.js
const db = require('../../config/db');
const LanThanhToanModel = require('../../models/shared/lanThanhToanModel');
const { AppError } = require('../../shared/errors/AppError');
const { buildMeta } = require('../../shared/utils/paging');
const { toNumber } = require('../../shared/utils/donDatPhong');
const { LTT_TRA_TRE } = require('../../shared/constants/thanhToan');

/**
 * Tab **Chuyển tiền trễ** của khách sạn (UC-KS-CHUYENTIENTRE-01, `TT-09`, `TT-10`).
 *
 * Chỉ đọc sổ `lan_thanh_toan` + đánh dấu đã xử lý. **Không** tạo đơn, không hồi sinh đơn,
 * không đụng `hoadonkhachsan`/`phong_ton_ngay`/`phong_da_dat` — tiền về muộn là chuyện
 * đối soát tài chính, không phải chuyện đặt phòng.
 *
 * `ksMa` luôn lấy từ token (`getHotelId`), không nhận từ query/body (SEC-10, `TT-14`).
 */

/** Dòng sổ ⇒ payload màn hình (§5.1 của UC). */
function toItem(row) {
  if (!row) return null;

  return {
    ltt_ma: row.ltt_ma,
    hdks_ma: row.hdks_ma,
    ltt_sotien: toNumber(row.ltt_sotien) ?? 0,
    // `null` = chưa nhận được đồng nào (dòng `DANG_GIU` lọt vào bộ lọc `TAT_CA`).
    ltt_sotiennhan: row.ltt_sotiennhan === null ? null : (toNumber(row.ltt_sotiennhan) ?? 0),
    ltt_noidung: row.ltt_noidung,
    ltt_tenkhach: row.ltt_tenkhach,
    ltt_sdt: row.ltt_sdt,
    ltt_mota: row.ltt_mota,
    ltt_han: row.ltt_han,
    ltt_thoidiemtt: row.ltt_thoidiemtt,
    ltt_trangthai: row.ltt_trangthai,
    ltt_ghichu: row.ltt_ghichu,
    ltt_xulyluc: row.ltt_xulyluc,
    ngan_hang: { ma: row.ltt_nhg_ma, ten: row.nhg_ten ?? null },
    so_tai_khoan: row.ltt_sotaikhoan,
  };
}

const ChuyenTienTreKSService = {
  /** Danh sách phân trang phía server (`FE-PAG-01..14`). */
  getPage: async (ksMa, query) => {
    const [rows, total] = await Promise.all([
      LanThanhToanModel.getPageCuaKS(ksMa, {
        limit: query.limit,
        offset: query.offset,
        trangThai: query.trangThai,
        q: query.q,
      }),
      LanThanhToanModel.demCuaKS(ksMa, { trangThai: query.trangThai, q: query.q }),
    ]);

    return { items: rows.map(toItem), meta: buildMeta(query, total) };
  },

  /** Số dòng theo từng trạng thái (huy hiệu menu + thẻ đầu trang). */
  getTongHop: async (ksMa) => ({ ...(await LanThanhToanModel.demTheoTrangThai(ksMa)) }),

  /**
   * Đánh dấu **Đã hoàn tiền** / **Bỏ qua** kèm ghi chú (`TT-10`).
   *
   * Chỉ đổi được dòng đang `TRA_TRE`; dòng của khách sạn khác ⇒ `404` (không lộ sự tồn
   * tại của dữ liệu — `TT-14`), dòng đã xử lý ⇒ `409` để tab thứ hai biết phải tải lại.
   */
  danhDauXuLy: async (ksMa, lttMa, { trangThai, ghiChu }) => {
    const client = await db.connect();

    try {
      await client.query('BEGIN');

      const so = await LanThanhToanModel.getTheoMaCuaKS(client, {
        ksMa,
        lttMa,
        khoa: true,
      });
      if (!so) throw AppError.notFound('Không tìm thấy khoản chuyển tiền');
      if (so.ltt_trangthai !== LTT_TRA_TRE) {
        throw new AppError('CONFLICT', 409, 'Dòng này đã được xử lý');
      }

      const soDong = await LanThanhToanModel.danhDauXuLy(client, {
        ksMa,
        lttMa,
        trangThai,
        ghiChu,
      });
      if (soDong === 0) throw new AppError('CONFLICT', 409, 'Dòng này đã được xử lý');

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    const sau = await LanThanhToanModel.getTheoMaCuaKS(db, { ksMa, lttMa });
    return toItem(sau);
  },
};

module.exports = ChuyenTienTreKSService;
