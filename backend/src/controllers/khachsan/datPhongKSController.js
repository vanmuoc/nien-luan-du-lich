// src/controllers/khachsan/datPhongKSController.js
const DatPhongKSService = require('../../services/khachsan/datPhongKSService');
const { getHotelId } = require('../../middlewares/auth');
const { ok, paginated } = require('../../shared/http/respond');

/** Khách sạn xem đơn khách đặt (UC-KS-DONHANG-01). */
const DatPhongKSController = {
  /** GET /api/dat-phong-ks */
  getPage: async (req, res, next) => {
    try {
      const { items, meta } = await DatPhongKSService.getPage(
        getHotelId(req),
        req.validatedQuery
      );
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** GET /api/dat-phong-ks/:hdksMa */
  getChiTiet: async (req, res, next) => {
    try {
      return ok(res, await DatPhongKSService.getDetail(getHotelId(req), req.params.hdksMa));
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = DatPhongKSController;
