// src/controllers/khachsan/khuController.js
const KhuService = require('../../services/khachsan/khuService');
const { getHotelId } = require('../../middlewares/auth');
const { ok, created, noContent, paginated } = require('../../shared/http/respond');

const KhuController = {
  getAll: async (req, res, next) => {
    try {
      return ok(res, await KhuService.getAll(getHotelId(req)));
    } catch (error) {
      return next(error);
    }
  },

  getPage: async (req, res, next) => {
    try {
      const { items, meta } = await KhuService.getPage(getHotelId(req), req.validatedQuery);
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await KhuService.create(getHotelId(req), req.body);
      return created(res, data, 'Thêm khu thành công');
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await KhuService.update(getHotelId(req), req.params.id, req.body);
      return ok(res, data, 'Cập nhật khu thành công');
    } catch (error) {
      return next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      await KhuService.delete(getHotelId(req), req.params.id);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = KhuController;
