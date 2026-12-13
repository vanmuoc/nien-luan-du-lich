// src/controllers/khachsan/dichVuKSGiaController.js
const DichVuKSGiaService = require('../../services/khachsan/dichVuKSGiaService');
const { getHotelId } = require('../../middlewares/auth');
const { ok, created, noContent } = require('../../shared/http/respond');

const DichVuKSGiaController = {
  list: async (req, res, next) => {
    try {
      return ok(res, await DichVuKSGiaService.list(getHotelId(req), req.params.id));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await DichVuKSGiaService.create(
        getHotelId(req),
        req.params.id,
        req.body
      );
      return created(res, data, 'Thêm mốc giá thành công');
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await DichVuKSGiaService.update(
        getHotelId(req),
        req.params.id,
        req.params.giaId,
        req.body
      );
      return ok(res, data, 'Cập nhật mốc giá thành công');
    } catch (error) {
      return next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      await DichVuKSGiaService.delete(getHotelId(req), req.params.id, req.params.giaId);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = DichVuKSGiaController;
