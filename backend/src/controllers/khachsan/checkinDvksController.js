// src/controllers/khachsan/checkinDvksController.js
const CheckinDvksService = require('../../services/khachsan/checkinDvksService');
const { getHotelId } = require('../../middlewares/auth');
const { ok, paginated } = require('../../shared/http/respond');

/** Lễ tân - nhận dịch vụ thực tế theo từng lượt (UC-KS-CHECKINDV-01). */
const CheckinDvksController = {
  /** GET /api/le-tan/dich-vu */
  getPage: async (req, res, next) => {
    try {
      const { items, meta } = await CheckinDvksService.getPage(
        getHotelId(req),
        req.validatedQuery
      );
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** POST /api/dat-phong-ks/:hdksMa/dich-vu/checkin */
  checkin: async (req, res, next) => {
    try {
      const data = await CheckinDvksService.checkin(
        getHotelId(req),
        req.params.hdksMa,
        req.body
      );
      const tong = data.checkin.reduce((sum, item) => sum + item.so_luong, 0);
      return ok(res, data, `Đã nhận ${tong} lượt dịch vụ`);
    } catch (error) {
      return next(error);
    }
  },

  /** DELETE /api/dat-phong-ks/:hdksMa/dich-vu/checkin/:dvksMa/:ngay/:donVi */
  huyCheckin: async (req, res, next) => {
    try {
      const data = await CheckinDvksService.huyCheckin(
        getHotelId(req),
        req.params.hdksMa,
        {
          dvksMa: req.params.dvksMa,
          ngay: req.params.ngay,
          donVi: Number(req.params.donVi),
        }
      );
      return ok(res, data, 'Đã huỷ lượt nhận dịch vụ');
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = CheckinDvksController;
