// src/controllers/khachsan/tangController.js
const TangService = require('../../services/khachsan/tangService');
const { getHotelId } = require('../../middlewares/auth');
const { ok, created, noContent, paginated } = require('../../shared/http/respond');

const TangController = {
  getAll: async (req, res, next) => {
    try {
      const data = await TangService.getAll(getHotelId(req), req.validatedQuery.khuMa);
      return ok(res, data);
    } catch (error) {
      return next(error);
    }
  },

  getPage: async (req, res, next) => {
    try {
      const { items, meta } = await TangService.getPage(getHotelId(req), req.validatedQuery);
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      const data = await TangService.getById(getHotelId(req), req.params.id);
      return ok(res, data);
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await TangService.create(getHotelId(req), req.body);
      return created(res, data, 'Thêm tầng thành công');
    } catch (error) {
      return next(error);
    }
  },

  createBulk: async (req, res, next) => {
    try {
      const data = await TangService.createBulk(getHotelId(req), req.body);
      return created(res, data, `Đã thêm ${data.length} tầng`);
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await TangService.update(getHotelId(req), req.params.id, req.body);
      return ok(res, data, 'Cập nhật tầng thành công');
    } catch (error) {
      return next(error);
    }
  },

  updateOrder: async (req, res, next) => {
    try {
      const data = await TangService.updateOrder(getHotelId(req), req.params.id, req.body.thu_tu);
      return ok(res, data, 'Cập nhật thứ tự tầng thành công');
    } catch (error) {
      return next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      await TangService.delete(getHotelId(req), req.params.id);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = TangController;
