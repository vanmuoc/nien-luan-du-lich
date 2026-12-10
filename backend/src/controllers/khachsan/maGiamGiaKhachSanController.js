// src/controllers/khachsan/maGiamGiaKhachSanController.js
const MaGiamGiaKhachSanService = require('../../services/khachsan/maGiamGiaKhachSanService');
const { getHotelId } = require('../../middlewares/auth');
const { created, paginated, ok, noContent } = require('../../shared/http/respond');

const MaGiamGiaKhachSanController = {
  getAll: async (req, res, next) => {
    try {
      const { items, meta } = await MaGiamGiaKhachSanService.getPage(
        getHotelId(req),
        req.validatedQuery
      );
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await MaGiamGiaKhachSanService.create(getHotelId(req), req.body);
      return created(res, data, 'Thêm mã giảm giá thành công');
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await MaGiamGiaKhachSanService.update(
        getHotelId(req),
        req.params.id,
        req.body
      );
      return ok(res, data, 'Cập nhật mã giảm giá thành công');
    } catch (error) {
      return next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      await MaGiamGiaKhachSanService.delete(getHotelId(req), req.params.id);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = MaGiamGiaKhachSanController;
