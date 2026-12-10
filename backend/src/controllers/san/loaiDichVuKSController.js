// src/controllers/san/loaiDichVuKSController.js
const LoaiDichVuKSService = require('../../services/san/loaiDichVuKSService');
const { ok, created, paginated, noContent } = require('../../shared/http/respond');

const LoaiDichVuKSController = {
  getAll: async (req, res, next) => {
    try {
      const { items, meta } = await LoaiDichVuKSService.getPage(req.validatedQuery);
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** Danh mục tra cứu cho dropdown (§6.5). */
  lookup: async (req, res, next) => {
    try {
      return ok(res, await LoaiDichVuKSService.getAll());
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      return ok(res, await LoaiDichVuKSService.getById(req.params.id));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await LoaiDichVuKSService.create(req.body);
      return created(res, data, 'Thêm loại dịch vụ thành công');
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await LoaiDichVuKSService.update(req.params.id, req.body);
      return ok(res, data, 'Cập nhật loại dịch vụ thành công');
    } catch (error) {
      return next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      await LoaiDichVuKSService.delete(req.params.id);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = LoaiDichVuKSController;
