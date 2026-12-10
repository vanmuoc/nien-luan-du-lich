// src/controllers/san/trangThaiPhongController.js
const TrangThaiPhongService = require('../../services/san/trangThaiPhongService');
const { ok, created, paginated, noContent } = require('../../shared/http/respond');

const TrangThaiPhongController = {
  getAll: async (req, res, next) => {
    try {
      const { items, meta } = await TrangThaiPhongService.getPage(req.validatedQuery);
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** Danh mục tra cứu cho dropdown (§6.5). */
  lookup: async (req, res, next) => {
    try {
      return ok(res, await TrangThaiPhongService.getAll());
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      return ok(res, await TrangThaiPhongService.getById(req.params.id));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await TrangThaiPhongService.create(req.body);
      return created(res, data, 'Thêm trạng thái phòng thành công');
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await TrangThaiPhongService.update(req.params.id, req.body);
      return ok(res, data, 'Cập nhật trạng thái phòng thành công');
    } catch (error) {
      return next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      await TrangThaiPhongService.delete(req.params.id);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = TrangThaiPhongController;
