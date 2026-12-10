// src/controllers/khachsan/khachSanController.js
const KhachSanService = require('../../services/khachsan/khachSanService');
const { paginated } = require('../../shared/http/respond');

const KhachSanController = {
  getAllForAdmin: async (req, res, next) => {
    try {
      const { items, meta } = await KhachSanService.getPage(req.validatedQuery);
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = KhachSanController;
