// src/controllers/khachsan/kienNghiKSController.js
const KienNghiKSService = require('../../services/khachsan/kienNghiKSService');
const { getHotelId } = require('../../middlewares/auth');
const { created, noContent, ok, paginated } = require('../../shared/http/respond');

const filesOf = (req) => ({
  hinhAnh: req.files?.hinhAnh || [],
  tepDinhKem: req.files?.tepDinhKem || [],
});

const KienNghiKSController = {
  getPage: async (req, res, next) => {
    try {
      const { items, meta } = await KienNghiKSService.getPage(
        getHotelId(req),
        req.validatedQuery
      );
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  getUnreadCount: async (req, res, next) => {
    try {
      return ok(res, await KienNghiKSService.getUnreadCount(getHotelId(req)));
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      return ok(
        res,
        await KienNghiKSService.getDetail(getHotelId(req), req.params.id)
      );
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await KienNghiKSService.create(
        getHotelId(req),
        req.body,
        filesOf(req)
      );
      return created(res, data, 'Gửi kiến nghị thành công');
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await KienNghiKSService.update(
        getHotelId(req),
        req.params.id,
        req.body,
        filesOf(req)
      );
      return ok(res, data, 'Cập nhật kiến nghị thành công');
    } catch (error) {
      return next(error);
    }
  },

  reply: async (req, res, next) => {
    try {
      const data = await KienNghiKSService.reply(
        getHotelId(req),
        req.params.id,
        req.body,
        filesOf(req)
      );
      return created(res, data, 'Đã gửi trả lời');
    } catch (error) {
      return next(error);
    }
  },

  remove: async (req, res, next) => {
    try {
      await KienNghiKSService.remove(getHotelId(req), req.params.id);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = KienNghiKSController;
