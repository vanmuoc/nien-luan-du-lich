// src/controllers/san/phiChiecKhauController.js
const PhiChiecKhauService = require('../../services/san/phiChiecKhauService');
const { ok } = require('../../shared/http/respond');

const PhiChiecKhauController = {
  /** Cây ngành hàng + phí gần nhất của sàn đang đăng nhập. */
  getTableData: async (req, res, next) => {
    try {
      return ok(res, await PhiChiecKhauService.getTable(req.auth.id));
    } catch (error) {
      return next(error);
    }
  },

  /** Ghi mức phí mới cho một ngành hàng (lưu lịch sử). */
  updateFee: async (req, res, next) => {
    try {
      const data = await PhiChiecKhauService.setFee(
        req.auth.id,
        req.params.id,
        req.body.pcks_phantram
      );
      return ok(res, data, 'Cập nhật phí chiết khấu thành công');
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = PhiChiecKhauController;
