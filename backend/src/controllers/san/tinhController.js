// src/controllers/san/tinhController.js
const TinhService = require('../../services/san/tinhService');
const { ok, created, paginated, noContent } = require('../../shared/http/respond');

const TinhController = {
  getAll: async (req, res, next) => {
    try {
      const { items, meta } = await TinhService.getPage(req.validatedQuery);
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** Danh mục tỉnh cho dropdown (không phân trang). */
  lookup: async (req, res, next) => {
    try {
      return ok(res, await TinhService.getAll());
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      return ok(res, await TinhService.getById(req.params.id));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await TinhService.create(req.body);
      return created(res, data, 'Thêm tỉnh thành công');
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await TinhService.update(req.params.id, req.body);
      return ok(res, data, 'Cập nhật tỉnh thành công');
    } catch (error) {
      return next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      await TinhService.delete(req.params.id);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = TinhController;
