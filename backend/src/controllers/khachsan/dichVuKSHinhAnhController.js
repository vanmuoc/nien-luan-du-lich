// src/controllers/khachsan/dichVuKSHinhAnhController.js
const DichVuKSHinhAnhService = require('../../services/khachsan/dichVuKSHinhAnhService');
const { getHotelId } = require('../../middlewares/auth');
const { ok, created, noContent } = require('../../shared/http/respond');

const DichVuKSHinhAnhController = {
  list: async (req, res, next) => {
    try {
      return ok(res, await DichVuKSHinhAnhService.list(getHotelId(req), req.params.id));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await DichVuKSHinhAnhService.create(
        getHotelId(req),
        req.params.id,
        req.body
      );
      return created(res, data, 'Thêm ảnh thành công');
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await DichVuKSHinhAnhService.update(
        getHotelId(req),
        req.params.id,
        req.params.hinhAnhId,
        req.body
      );
      return ok(res, data, 'Cập nhật ảnh thành công');
    } catch (error) {
      return next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      await DichVuKSHinhAnhService.delete(
        getHotelId(req),
        req.params.id,
        req.params.hinhAnhId
      );
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = DichVuKSHinhAnhController;
