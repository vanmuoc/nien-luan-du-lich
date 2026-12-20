// src/routes/khachsan/tonPhongKSRoutes.js
const express = require('express');
const Controller = require('../../controllers/khachsan/tonPhongKSController');
const PhongVohieuController = require('../../controllers/khachsan/phongVohieuController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate, validateQuery } = require('../../middlewares/validate');
const {
  validateLuoiQuery,
  validateChiTietQuery,
  validatePhongVohieuBody,
} = require('../../validators/khachsan/tonPhongKSValidator');

const router = express.Router();

/**
 * Chỉ khách sạn đang đăng nhập xem/ghi dữ liệu của mình (BE-AUTH-10, TON-19).
 * Hai route ghi duy nhất là vô hiệu và mở lại phòng (UC-KS-VOHIEU-01, `VH-01`);
 * mọi thao tác khác vẫn đi qua luồng sẵn có (đặt phòng, bảng giá).
 */
const hotelOnly = [verifyToken, requireRole('hotel')];

// Route cố định phải đặt trước route gốc.
router.get(
  '/chi-tiet',
  ...hotelOnly,
  validateQuery(validateChiTietQuery),
  Controller.getChiTiet
);

router.post(
  '/vo-hieu',
  ...hotelOnly,
  validate(validatePhongVohieuBody),
  PhongVohieuController.voHieu
);

router.post(
  '/mo-lai',
  ...hotelOnly,
  validate(validatePhongVohieuBody),
  PhongVohieuController.moLai
);

router.get('/', ...hotelOnly, validateQuery(validateLuoiQuery), Controller.getLuoi);

module.exports = router;
