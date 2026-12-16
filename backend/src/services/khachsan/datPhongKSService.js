// src/services/khachsan/datPhongKSService.js
const DatPhongModel = require('../../models/khachhang/datPhongModel');
const { AppError } = require('../../shared/errors/AppError');
const { buildMeta } = require('../../shared/utils/paging');
const { toDonItem, toDonChiTiet } = require('../../shared/utils/donDatPhong');

/**
 * Khách sạn xem đơn khách đặt (UC-KS-DONHANG-01). Chỉ đọc.
 * `ksMa` luôn lấy từ token (`getHotelId`), không nhận từ query/body (SEC-10).
 */
const DatPhongKSService = {
  /** Danh sách đơn của khách sạn: phân trang + lọc trạng thái + tìm mã đơn/tên khách/SĐT. */
  getPage: async (ksMa, query) => {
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
    const don = await DatPhongModel.getChiTietDayDu(hdksMa);
    if (!don || don.dau.ks_ma !== ksMa) {
      throw AppError.notFound('Không tìm thấy đơn');
    }
    return toDonChiTiet(don, { anThongTinNoiBo: false });
  },
};

module.exports = DatPhongKSService;
