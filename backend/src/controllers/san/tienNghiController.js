// src/controllers/san/tienNghiController.js
const TienNghiService = require('../../services/san/tienNghiService');
const { ok, created, paginated, noContent } = require('../../shared/http/respond');

const TienNghiController = {
  getAll: async (req, res, next) => {
    try {
      const { items, meta } = await TienNghiService.getPage(req.validatedQuery);
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** Danh mục tra cứu cho dropdown (§6.5). */
  lookup: async (req, res, next) => {
    try {
      return ok(res, await TienNghiService.getAll());
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      return ok(res, await TienNghiService.getById(req.params.id));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await TienNghiService.create(req.body);
      return created(res, data, 'Thêm tiện nghi thành công');
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await TienNghiService.update(req.params.id, req.body);
      return ok(res, data, 'Cập nhật tiện nghi thành công');
    } catch (error) {
      return next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      await TienNghiService.delete(req.params.id);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = TienNghiController;
