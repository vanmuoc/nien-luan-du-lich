// src/controllers/san/khungGioController.js
const KhungGioService = require('../../services/san/khungGioService');
const { getHotelId } = require('../../middlewares/auth');
const { ok, created, noContent, paginated } = require('../../shared/http/respond');

const KhungGioController = {
  getAll: async (req, res, next) => {
    try {
      // ks_ma lấy từ token, không tin query (BE-AUTH-10, SEC-10)
      return ok(res, await KhungGioService.getAll(getHotelId(req)));
    } catch (error) {
      return next(error);
    }
  },

  getPage: async (req, res, next) => {
    try {
      const { items, meta } = await KhungGioService.getPage(getHotelId(req), req.validatedQuery);
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await KhungGioService.create(getHotelId(req), req.body);
      return created(res, data, 'Thêm khung giờ thành công');
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await KhungGioService.update(getHotelId(req), req.params.id, req.body);
      return ok(res, data, 'Cập nhật khung giờ thành công');
    } catch (error) {
      return next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      await KhungGioService.delete(getHotelId(req), req.params.id);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = KhungGioController;
