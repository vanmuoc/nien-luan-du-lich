// src/controllers/khachsan/checkinKSController.js
const CheckinKSService = require('../../services/khachsan/checkinKSService');
const { getHotelId } = require('../../middlewares/auth');
const { ok, paginated } = require('../../shared/http/respond');

/** Lễ tân - nhận phòng / trả phòng thực tế theo suất phòng (UC-KS-CHECKIN-01, UC-KS-TRAPHONG-01). */
const CheckinKSController = {
  /** GET /api/le-tan */
  getPage: async (req, res, next) => {
    try {
      const { items, meta } = await CheckinKSService.getPage(
        getHotelId(req),
        req.validatedQuery
      );
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** POST /api/dat-phong-ks/:hdksMa/checkin */
  checkin: async (req, res, next) => {
    try {
      const data = await CheckinKSService.checkin(
        getHotelId(req),
        req.params.hdksMa,
        req.body
      );
      return ok(res, data, `Đã nhận phòng ${data.checkin.length} suất`);
    } catch (error) {
      return next(error);
    }
  },

  /** PUT /api/dat-phong-ks/:hdksMa/checkin/:donVi/khach (CI-24) */
  suaKhach: async (req, res, next) => {
    try {
      const data = await CheckinKSService.suaKhach(
        getHotelId(req),
        req.params.hdksMa,
        Number(req.params.donVi),
        req.body
      );
      return ok(res, data, `Đã lưu ${data.so_khach} khách của suất ${data.don_vi}`);
    } catch (error) {
      return next(error);
    }
  },

  /** DELETE /api/dat-phong-ks/:hdksMa/checkin/:donVi */
  huyCheckin: async (req, res, next) => {
    try {
      const data = await CheckinKSService.huyCheckin(
        getHotelId(req),
        req.params.hdksMa,
        req.params.donVi
      );
      return ok(res, data, 'Đã huỷ nhận phòng');
    } catch (error) {
      return next(error);
    }
  },

  /** POST /api/dat-phong-ks/:hdksMa/checkout */
  checkout: async (req, res, next) => {
    try {
      const data = await CheckinKSService.checkout(
        getHotelId(req),
        req.params.hdksMa,
        req.body
      );
      return ok(res, data, `Đã trả phòng ${data.checkout.length} suất`);
    } catch (error) {
      return next(error);
    }
  },

  /** DELETE /api/dat-phong-ks/:hdksMa/checkout/:donVi */
  huyCheckout: async (req, res, next) => {
    try {
      const data = await CheckinKSService.huyCheckout(
        getHotelId(req),
        req.params.hdksMa,
        req.params.donVi
      );
      return ok(res, data, 'Đã huỷ trả phòng');
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = CheckinKSController;
