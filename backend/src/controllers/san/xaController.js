// src/controllers/san/xaController.js
const XaService = require('../../services/san/xaService');
const { ok, created, paginated, noContent } = require('../../shared/http/respond');

const XaController = {
  getAll: async (req, res, next) => {
    try {
      const { items, meta } = await XaService.getPage(req.validatedQuery);
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** Danh mục xã của một tỉnh cho dropdown (không phân trang). */
  lookup: async (req, res, next) => {
    try {
      return ok(res, await XaService.getAll(req.validatedQuery.th_ma));
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      return ok(res, await XaService.getById(req.params.id));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await XaService.create(req.body);
      return created(res, data, 'Thêm xã thành công');
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await XaService.update(req.params.id, req.body);
      return ok(res, data, 'Cập nhật xã thành công');
    } catch (error) {
      return next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      await XaService.delete(req.params.id);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = XaController;
