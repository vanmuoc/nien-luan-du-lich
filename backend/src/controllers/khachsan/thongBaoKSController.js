// src/controllers/khachsan/thongBaoKSController.js
const ThongBaoKSService = require('../../services/khachsan/thongBaoKSService');
const { getHotelId } = require('../../middlewares/auth');
const { ok, paginated } = require('../../shared/http/respond');

const ThongBaoKSController = {
  getPage: async (req, res, next) => {
    try {
      const { items, meta } = await ThongBaoKSService.getPage(
        getHotelId(req),
        req.validatedQuery
      );
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  getUnreadCount: async (req, res, next) => {
    try {
      return ok(res, await ThongBaoKSService.getUnreadCount(getHotelId(req)));
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      return ok(res, await ThongBaoKSService.getDetail(getHotelId(req), req.params.id));
    } catch (error) {
      return next(error);
    }
  },

  markRead: async (req, res, next) => {
    try {
      const data = await ThongBaoKSService.markRead(getHotelId(req), req.params.id);
      return ok(res, data, 'Đã đánh dấu đã đọc');
    } catch (error) {
      return next(error);
    }
  },

  markAllRead: async (req, res, next) => {
    try {
      const data = await ThongBaoKSService.markAllRead(getHotelId(req));
      return ok(res, data, 'Đã đánh dấu tất cả là đã đọc');
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = ThongBaoKSController;
