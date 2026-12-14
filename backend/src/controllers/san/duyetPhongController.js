// src/controllers/san/duyetPhongController.js
const DuyetPhongService = require('../../services/san/duyetPhongService');
const { ok, paginated } = require('../../shared/http/respond');

const DuyetPhongController = {
  getAll: async (req, res, next) => {
    try {
      const { items, meta } = await DuyetPhongService.getPage(req.validatedQuery);
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  getDetail: async (req, res, next) => {
    try {
      const data = await DuyetPhongService.getDetail(req.params.id);
      return ok(res, data);
    } catch (error) {
      return next(error);
    }
  },

  updateStatus: async (req, res, next) => {
    try {
      const data = await DuyetPhongService.updateStatus(req.params.id, req.body);
      return ok(res, data, 'Cập nhật trạng thái phòng thành công');
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = DuyetPhongController;
