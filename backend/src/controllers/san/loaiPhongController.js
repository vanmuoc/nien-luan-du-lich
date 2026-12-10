// src/controllers/san/loaiPhongController.js
const LoaiPhongService = require('../../services/san/loaiPhongService');
const { ok, created, paginated, noContent } = require('../../shared/http/respond');

const LoaiPhongController = {
  getAll: async (req, res, next) => {
    try {
      const { items, meta } = await LoaiPhongService.getPage(req.validatedQuery);
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** Danh mục tra cứu cho dropdown (§6.5). */
  lookup: async (req, res, next) => {
    try {
      return ok(res, await LoaiPhongService.getAll());
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      return ok(res, await LoaiPhongService.getById(req.params.id));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await LoaiPhongService.create(req.body);
      return created(res, data, 'Thêm loại phòng thành công');
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await LoaiPhongService.update(req.params.id, req.body);
      return ok(res, data, 'Cập nhật loại phòng thành công');
    } catch (error) {
      return next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      await LoaiPhongService.delete(req.params.id);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = LoaiPhongController;
