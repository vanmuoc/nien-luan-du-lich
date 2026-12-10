// src/controllers/san/maGiamGiaSanController.js
const MaGiamGiaSanService = require('../../services/san/maGiamGiaSanService');
const { ok, created, paginated, noContent } = require('../../shared/http/respond');

const MaGiamGiaSanController = {
  getAll: async (req, res, next) => {
    try {
      const { items, meta } = await MaGiamGiaSanService.getPage(req.validatedQuery);
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      return ok(res, await MaGiamGiaSanService.getById(req.params.id));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await MaGiamGiaSanService.create(req.body, req.auth.id);
      return created(res, data, 'Tạo mã giảm giá thành công');
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await MaGiamGiaSanService.update(req.params.id, req.body);
      return ok(res, data, 'Cập nhật mã giảm giá thành công');
    } catch (error) {
      return next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      await MaGiamGiaSanService.delete(req.params.id);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = MaGiamGiaSanController;
