// src/controllers/san/thongBaoAdminController.js
const ThongBaoAdminService = require('../../services/san/thongBaoAdminService');
const { created, noContent, ok, paginated } = require('../../shared/http/respond');

const ThongBaoAdminController = {
  getPage: async (req, res, next) => {
    try {
      const { items, meta } = await ThongBaoAdminService.getPage(req.validatedQuery);
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      return ok(res, await ThongBaoAdminService.getById(req.params.id));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const files = {
        hinhAnh: req.files?.hinhAnh || [],
        tepDinhKem: req.files?.tepDinhKem || [],
      };
      const data = await ThongBaoAdminService.create(req.body, req.auth.id, files);
      return created(res, data, 'Gửi thông báo thành công');
    } catch (error) {
      return next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      await ThongBaoAdminService.delete(req.params.id);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = ThongBaoAdminController;
