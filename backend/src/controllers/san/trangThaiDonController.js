// src/controllers/san/trangThaiDonController.js
const TrangThaiDonService = require('../../services/san/trangThaiDonService');
const { ok, created, paginated, noContent } = require('../../shared/http/respond');

const TrangThaiDonController = {
  getAll: async (req, res, next) => {
    try {
      const { items, meta } = await TrangThaiDonService.getPage(req.validatedQuery);
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** Danh mục tra cứu cho dropdown (§6.5). */
  lookup: async (req, res, next) => {
    try {
      return ok(res, await TrangThaiDonService.getAll());
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      return ok(res, await TrangThaiDonService.getById(req.params.id));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await TrangThaiDonService.create(req.body);
      return created(res, data, 'Thêm trạng thái đơn thành công');
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await TrangThaiDonService.update(req.params.id, req.body);
      return ok(res, data, 'Cập nhật trạng thái đơn thành công');
    } catch (error) {
      return next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      await TrangThaiDonService.delete(req.params.id);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = TrangThaiDonController;
