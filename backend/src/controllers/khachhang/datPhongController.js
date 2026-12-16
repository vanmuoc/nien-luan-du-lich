// src/controllers/khachhang/datPhongController.js
const DatPhongService = require('../../services/khachhang/datPhongService');
const { created, ok, paginated } = require('../../shared/http/respond');

/** Khách đặt phòng + xem đơn của mình (UC-KH-DATPHONG-03, UC-KH-TAIKHOAN-03). */
const DatPhongController = {
  /** POST /api/auth/customer/orders */
  taoDon: async (req, res, next) => {
    try {
      const data = await DatPhongService.taoDon(req.auth.id, req.body);
      return created(res, data, 'Đã giữ phòng, chờ thanh toán');
    } catch (error) {
      return next(error);
    }
  },

  /** GET /api/auth/customer/orders */
  getDanhSach: async (req, res, next) => {
    try {
      const { items, meta } = await DatPhongService.getDonCuaToi(
        req.auth.id,
        req.validatedQuery
      );
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** GET /api/auth/customer/orders/:hdksMa */
  getChiTiet: async (req, res, next) => {
    try {
      return ok(res, await DatPhongService.getChiTietCuaKhach(req.auth.id, req.params.hdksMa));
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = DatPhongController;
