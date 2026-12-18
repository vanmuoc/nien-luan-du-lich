// src/services/khachsan/datPhongKSService.js
const DatPhongModel = require('../../models/khachhang/datPhongModel');
const { AppError } = require('../../shared/errors/AppError');
const { buildMeta } = require('../../shared/utils/paging');
const ThanhToanService = require('../khachhang/thanhToanService');
const { toDonItem, toDonChiTiet } = require('../../shared/utils/donDatPhong');
const { TT_CHUA_THANH_TOAN } = require('../../shared/constants/thanhToan');

/**
 * Khách sạn xem đơn khách đặt (UC-KS-DONHANG-01). Chỉ đọc.
 * `ksMa` luôn lấy từ token (`getHotelId`), không nhận từ query/body (SEC-10).
 */
const DatPhongKSService = {
  /** Danh sách đơn của khách sạn: phân trang + lọc trạng thái + tìm mã đơn/tên khách/SĐT. */
  getPage: async (ksMa, query) => {
    // Quét đơn quá hạn thanh toán trước khi đọc (UC-KH-THANHTOAN-01).
    await ThanhToanService.quetDonQuaHan();

    const [items, total] = await Promise.all([
      DatPhongModel.listDon({
        ksMa,
        limit: query.limit,
        offset: query.offset,
        ttd: query.ttd,
        q: query.q,
      }),
      DatPhongModel.countDon({ ksMa, ttd: query.ttd, q: query.q }),
    ]);

    return { items: items.map(toDonItem), meta: buildMeta(query, total) };
  },

  /** Chi tiết một đơn của chính khách sạn; đơn của khách sạn khác ⇒ `404`. */
  getDetail: async (ksMa, hdksMa) => {
    await ThanhToanService.quetDonQuaHan();

    // `phongVatLy`: từng suất = phòng vật lý + nhận phòng thực tế (UC-KS-CHECKIN-01).
    const don = await DatPhongModel.getChiTietDayDu(hdksMa, { phongVatLy: true });
    // Đơn tạm đang giữ 2 phút là phiên QR của khách, không phải đơn của khách sạn (`TT-03`).
    if (
      !don ||
      don.dau.ks_ma !== ksMa ||
      don.dau.hdks_trangthai_tt === TT_CHUA_THANH_TOAN
    ) {
      throw AppError.notFound('Không tìm thấy đơn');
    }
    return toDonChiTiet(don, { anThongTinNoiBo: false });
  },
};

module.exports = DatPhongKSService;
