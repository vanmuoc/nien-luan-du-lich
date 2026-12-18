// src/controllers/khachhang/thanhToanController.js
const ThanhToanService = require('../../services/khachhang/thanhToanService');
const { ok } = require('../../shared/http/respond');

/**
 * Khách tạo QR chuyển khoản và hỏi lại trạng thái thanh toán
 * (UC-KH-THANHTOAN-01). `kh_ma` lấy từ token (`req.auth.id`) — SEC-10.
 */
const ThanhToanController = {
  /**
   * POST /api/auth/customer/orders/:hdksMa/payment
   *
   * Idempotent: đơn còn giao dịch chưa hết hạn thì trả lại giao dịch đó ⇒ luôn `200`.
   */
  taoThanhToan: async (req, res, next) => {
    try {
      const data = await ThanhToanService.taoThanhToan(req.auth.id, req.params.hdksMa);
      return ok(res, data);
    } catch (error) {
      return next(error);
    }
  },

  /** GET /api/auth/customer/orders/:hdksMa/payment — FE hỏi lại mỗi 5 giây. */
  getTrangThai: async (req, res, next) => {
    try {
      return ok(res, await ThanhToanService.getTrangThaiCuaKhach(req.auth.id, req.params.hdksMa));
    } catch (error) {
      return next(error);
    }
  },

  /**
   * POST /api/auth/customer/orders/:hdksMa/cancel — khách đóng mã QR, huỷ giữ chỗ chưa trả
   * tiền: hoàn tồn + **xoá cứng** đơn tạm (`TT-04`). Idempotent nên gọi lại vẫn `200`.
   */
  huyDon: async (req, res, next) => {
    try {
      return ok(
        res,
        await ThanhToanService.huyDonCuaKhach(req.auth.id, req.params.hdksMa),
        'Đã huỷ đơn giữ chỗ'
      );
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = ThanhToanController;
