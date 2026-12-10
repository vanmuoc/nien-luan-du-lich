// src/controllers/khachsan/danhMucPhongController.js
const DanhMucPhongService = require('../../services/khachsan/danhMucPhongService');
const { getHotelId } = require('../../middlewares/auth');
const { ok, created, noContent, paginated } = require('../../shared/http/respond');

const DanhMucPhongController = {
  getAll: async (req, res, next) => {
    try {
      return ok(res, await DanhMucPhongService.getAll(getHotelId(req)));
    } catch (error) {
      return next(error);
    }
  },

  getPage: async (req, res, next) => {
    try {
      const { items, meta } = await DanhMucPhongService.getPage(getHotelId(req), req.validatedQuery);
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await DanhMucPhongService.create(getHotelId(req), req.body);
      return created(res, data, 'Thêm danh mục phòng thành công');
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await DanhMucPhongService.update(getHotelId(req), req.params.id, req.body);
      return ok(res, data, 'Cập nhật danh mục phòng thành công');
    } catch (error) {
      return next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      await DanhMucPhongService.delete(getHotelId(req), req.params.id);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = DanhMucPhongController;
