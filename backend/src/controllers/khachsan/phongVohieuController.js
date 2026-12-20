// src/controllers/khachsan/phongVohieuController.js
const PhongVohieuService = require('../../services/khachsan/phongVohieuService');
const { getHotelId } = require('../../middlewares/auth');
const { ok } = require('../../shared/http/respond');

/**
 * Vô hiệu / mở lại phòng từ màn tra cứu (UC-KS-VOHIEU-01).
 * Controller chỉ đọc input → gọi service → trả response (BE-CT-01..03); `ks_ma` lấy từ
 * token, không nhận từ body (BE-AUTH-10).
 */
const PhongVohieuController = {
  /** `POST /api/ton-phong-ks/vo-hieu` — vô hiệu một phòng từ hôm nay. */
  voHieu: async (req, res, next) => {
    try {
      const { message, ...data } = await PhongVohieuService.voHieu(
        getHotelId(req),
        req.body
      );
      return ok(res, data, message);
    } catch (error) {
      return next(error);
    }
  },

  /** `POST /api/ton-phong-ks/mo-lai` — mở lại phòng đang vô hiệu. */
  moLai: async (req, res, next) => {
    try {
      const { message, ...data } = await PhongVohieuService.moLai(
        getHotelId(req),
        req.body
      );
      return ok(res, data, message);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = PhongVohieuController;
