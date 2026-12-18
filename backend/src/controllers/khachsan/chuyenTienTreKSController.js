// src/controllers/khachsan/chuyenTienTreKSController.js
const ChuyenTienTreKSService = require('../../services/khachsan/chuyenTienTreKSService');
const { getHotelId } = require('../../middlewares/auth');
const { ok, paginated } = require('../../shared/http/respond');

/**
 * Khách sạn xem và xử lý tiền khách chuyển trễ (UC-KS-CHUYENTIENTRE-01, `TT-09`, `TT-10`).
 * `ks_ma` luôn lấy từ token (`getHotelId`) — SEC-10, `TT-14`.
 */
const ChuyenTienTreKSController = {
  /** GET /api/chuyen-tien-tre-ks */
  getPage: async (req, res, next) => {
    try {
      const { items, meta } = await ChuyenTienTreKSService.getPage(
        getHotelId(req),
        req.validatedQuery
      );
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** GET /api/chuyen-tien-tre-ks/tong-hop */
  getTongHop: async (req, res, next) => {
    try {
      return ok(res, await ChuyenTienTreKSService.getTongHop(getHotelId(req)));
    } catch (error) {
      return next(error);
    }
  },

  /** PATCH /api/chuyen-tien-tre-ks/:lttMa — Đã hoàn tiền / Bỏ qua + ghi chú. */
  danhDauXuLy: async (req, res, next) => {
    try {
      const data = await ChuyenTienTreKSService.danhDauXuLy(
        getHotelId(req),
        req.params.lttMa,
        req.body
      );
      return ok(res, data, 'Đã cập nhật xử lý');
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = ChuyenTienTreKSController;
