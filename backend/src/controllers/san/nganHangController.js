// src/controllers/san/nganHangController.js
const NganHangService = require('../../services/san/nganHangService');
const { ok, created, paginated, noContent } = require('../../shared/http/respond');

const NganHangController = {
  getAll: async (req, res, next) => {
    try {
      const { items, meta } = await NganHangService.getPage(req.validatedQuery);
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** Danh mục tra cứu cho dropdown (§6.5). */
  lookup: async (req, res, next) => {
    try {
      return ok(res, await NganHangService.getAll());
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      return ok(res, await NganHangService.getById(req.params.id));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await NganHangService.create(req.body);
      return created(res, data, 'Thêm ngân hàng thành công');
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await NganHangService.update(req.params.id, req.body);
      return ok(res, data, 'Cập nhật ngân hàng thành công');
    } catch (error) {
      return next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      await NganHangService.delete(req.params.id);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = NganHangController;
