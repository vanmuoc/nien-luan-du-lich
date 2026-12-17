// src/controllers/khachsan/tonPhongKSController.js
const TonPhongKSService = require('../../services/khachsan/tonPhongKSService');
const { getHotelId } = require('../../middlewares/auth');
const { ok, paginated } = require('../../shared/http/respond');

/**
 * Màn "Tra cứu phòng trống" của khách sạn (UC-KS-TRACUU-01).
 * Controller chỉ đọc input → gọi service → trả response (BE-CT-01..03); `ks_ma` luôn lấy
 * từ token, không tin query (BE-AUTH-10).
 */
const TonPhongKSController = {
  /** `GET /api/ton-phong-ks` — lưới phòng vật lý × khung giờ của một ngày (§5.1). */
  getLuoi: async (req, res, next) => {
    try {
      const { items, meta } = await TonPhongKSService.getLuoi(
        getHotelId(req),
        req.validatedQuery
      );
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** `GET /api/ton-phong-ks/chi-tiet` — chi tiết một ô (§5.2). */
  getChiTiet: async (req, res, next) => {
    try {
      const data = await TonPhongKSService.getChiTietO(getHotelId(req), req.validatedQuery);
      return ok(res, data, 'OK');
    } catch (error) {
      return next(error);
    }
  },

  /** `GET /api/ton-dich-vu-ks` — bảng dịch vụ × N ngày (§5.3). */
  getTonDichVu: async (req, res, next) => {
    try {
      const { items, meta } = await TonPhongKSService.getTonDichVu(
        getHotelId(req),
        req.validatedQuery
      );
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = TonPhongKSController;
