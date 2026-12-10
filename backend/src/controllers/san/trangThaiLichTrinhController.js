// src/controllers/san/trangThaiLichTrinhController.js
const TrangThaiLichTrinhService = require('../../services/san/trangThaiLichTrinhService');
const { ok, created, paginated, noContent } = require('../../shared/http/respond');

const TrangThaiLichTrinhController = {
  getAll: async (req, res, next) => {
    try {
      const { items, meta } = await TrangThaiLichTrinhService.getPage(req.validatedQuery);
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** Danh mục tra cứu cho dropdown (§6.5). */
  lookup: async (req, res, next) => {
    try {
      return ok(res, await TrangThaiLichTrinhService.getAll());
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      return ok(res, await TrangThaiLichTrinhService.getById(req.params.id));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await TrangThaiLichTrinhService.create(req.body);
      return created(res, data, 'Thêm trạng thái lịch trình thành công');
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await TrangThaiLichTrinhService.update(req.params.id, req.body);
      return ok(res, data, 'Cập nhật trạng thái lịch trình thành công');
    } catch (error) {
      return next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      await TrangThaiLichTrinhService.delete(req.params.id);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = TrangThaiLichTrinhController;
