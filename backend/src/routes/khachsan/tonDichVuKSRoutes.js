// src/routes/khachsan/tonDichVuKSRoutes.js
const express = require('express');
const Controller = require('../../controllers/khachsan/tonPhongKSController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validateQuery } = require('../../middlewares/validate');
const { validateDichVuQuery } = require('../../validators/khachsan/tonPhongKSValidator');

const router = express.Router();
const hotelOnly = [verifyToken, requireRole('hotel')];

/**
 * `GET /api/ton-dich-vu-ks` — bảng dịch vụ × 7 ngày của khách sạn đang đăng nhập
 * (UC-KS-TRACUU-01 §5.3). Dùng chung controller với màn phòng vì cùng một màn hình.
 */
router.get('/', ...hotelOnly, validateQuery(validateDichVuQuery), Controller.getTonDichVu);

module.exports = router;
