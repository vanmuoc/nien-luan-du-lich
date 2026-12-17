// src/routes/khachsan/tonPhongKSRoutes.js
const express = require('express');
const Controller = require('../../controllers/khachsan/tonPhongKSController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validateQuery } = require('../../middlewares/validate');
const {
  validateLuoiQuery,
  validateChiTietQuery,
} = require('../../validators/khachsan/tonPhongKSValidator');

const router = express.Router();

/**
 * Chỉ khách sạn đang đăng nhập xem dữ liệu của mình (BE-AUTH-10, TON-19).
 * Không có endpoint ghi: màn hình chỉ tra cứu.
 */
const hotelOnly = [verifyToken, requireRole('hotel')];

// Route cố định phải đặt trước route gốc.
router.get(
  '/chi-tiet',
  ...hotelOnly,
  validateQuery(validateChiTietQuery),
  Controller.getChiTiet
);

router.get('/', ...hotelOnly, validateQuery(validateLuoiQuery), Controller.getLuoi);

module.exports = router;
