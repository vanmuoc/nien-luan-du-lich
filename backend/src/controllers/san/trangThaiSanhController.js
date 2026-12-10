// src/controllers/san/trangThaiSanhController.js
const TrangThaiSanhService = require('../../services/san/trangThaiSanhService');
const { ok, created, paginated, noContent } = require('../../shared/http/respond');

const TrangThaiSanhController = {
  getAll: async (req, res, next) => {
    try {
      const { items, meta } = await TrangThaiSanhService.getPage(req.validatedQuery);
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** Danh mục tra cứu cho dropdown (§6.5). */
  lookup: async (req, res, next) => {
    try {
      return ok(res, await TrangThaiSanhService.getAll());
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      return ok(res, await TrangThaiSanhService.getById(req.params.id));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await TrangThaiSanhService.create(req.body);
      return created(res, data, 'Thêm trạng thái sảnh thành công');
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await TrangThaiSanhService.update(req.params.id, req.body);
      return ok(res, data, 'Cập nhật trạng thái sảnh thành công');
    } catch (error) {
      return next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      await TrangThaiSanhService.delete(req.params.id);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = TrangThaiSanhController;
