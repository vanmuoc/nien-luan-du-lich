// src/controllers/san/kienNghiAdminController.js
const KienNghiAdminService = require('../../services/san/kienNghiAdminService');
const { created, ok, paginated } = require('../../shared/http/respond');

const filesOf = (req) => ({
  hinhAnh: req.files?.hinhAnh || [],
  tepDinhKem: req.files?.tepDinhKem || [],
});

const KienNghiAdminController = {
  getPage: async (req, res, next) => {
    try {
      const { items, meta } = await KienNghiAdminService.getPage(req.validatedQuery);
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  getUnreadCount: async (req, res, next) => {
    try {
      return ok(res, await KienNghiAdminService.getUnreadCount());
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      return ok(res, await KienNghiAdminService.getDetail(req.params.id));
    } catch (error) {
      return next(error);
    }
  },

  reply: async (req, res, next) => {
    try {
      const data = await KienNghiAdminService.reply(
        req.auth.id,
        req.params.id,
        req.body,
        filesOf(req)
      );
      return created(res, data, 'Đã gửi trả lời');
    } catch (error) {
      return next(error);
    }
  },

  close: async (req, res, next) => {
    try {
      const data = await KienNghiAdminService.close(req.params.id);
      return ok(res, data, 'Đã đóng kiến nghị');
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = KienNghiAdminController;
