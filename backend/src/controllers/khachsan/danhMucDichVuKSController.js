// src/controllers/khachsan/danhMucDichVuKSController.js
const DanhMucDichVuKSService = require('../../services/khachsan/danhMucDichVuKSService');
const { getHotelId } = require('../../middlewares/auth');
const { ok, created, noContent, paginated } = require('../../shared/http/respond');

const DanhMucDichVuKSController = {
  getAll: async (req, res, next) => {
    try {
      return ok(res, await DanhMucDichVuKSService.getAll(getHotelId(req)));
    } catch (error) {
      return next(error);
    }
  },

  getPage: async (req, res, next) => {
    try {
      const { items, meta } = await DanhMucDichVuKSService.getPage(getHotelId(req), req.validatedQuery);
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await DanhMucDichVuKSService.create(getHotelId(req), req.body);
      return created(res, data, 'Thêm danh mục dịch vụ thành công');
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await DanhMucDichVuKSService.update(getHotelId(req), req.params.id, req.body);
      return ok(res, data, 'Cập nhật danh mục dịch vụ thành công');
    } catch (error) {
      return next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      await DanhMucDichVuKSService.delete(getHotelId(req), req.params.id);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = DanhMucDichVuKSController;
