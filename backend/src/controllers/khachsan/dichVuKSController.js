// src/controllers/khachsan/dichVuKSController.js
const DichVuKSService = require('../../services/khachsan/dichVuKSService');
const { getHotelId } = require('../../middlewares/auth');
const { ok, created, noContent, paginated } = require('../../shared/http/respond');

const DichVuKSController = {
  getPage: async (req, res, next) => {
    try {
      const { items, meta } = await DichVuKSService.getPage(getHotelId(req), req.validatedQuery);
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      return ok(res, await DichVuKSService.getById(getHotelId(req), req.params.id));
    } catch (error) {
      return next(error);
    }
  },

  /** Tồn theo ngày (chỉ đọc) — UC-KH-DATPHONG-02. */
  getTon: async (req, res, next) => {
    try {
      const { soNgay } = req.validatedQuery || {};
      return ok(res, await DichVuKSService.getTon(getHotelId(req), req.params.id, soNgay));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await DichVuKSService.create(getHotelId(req), req.body);
      return created(res, data, 'Thêm dịch vụ thành công');
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await DichVuKSService.update(getHotelId(req), req.params.id, req.body);
      return ok(res, data, 'Cập nhật dịch vụ thành công');
    } catch (error) {
      return next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      await DichVuKSService.delete(getHotelId(req), req.params.id);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = DichVuKSController;
