// src/routes/khachsan/leTanRoutes.js
const express = require('express');
const CheckinKSController = require('../../controllers/khachsan/checkinKSController');
const CheckinDvksController = require('../../controllers/khachsan/checkinDvksController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validateQuery } = require('../../middlewares/validate');
const { validateLeTanQuery } = require('../../validators/khachsan/checkinKSValidator');
const { validateDichVuQuery } = require('../../validators/khachsan/checkinDvksValidator');

const router = express.Router();

// Lễ tân chỉ dành cho khách sạn đang đăng nhập (BE-AUTH-01, BE-AUTH-10).
router.use(verifyToken, requireRole('hotel'));

router.get('/', validateQuery(validateLeTanQuery), CheckinKSController.getPage);

// Nhận dịch vụ thực tế theo từng lượt (UC-KS-CHECKINDV-01): danh sách dòng dịch vụ của ngày.
router.get(
  '/dich-vu',
  validateQuery(validateDichVuQuery),
  CheckinDvksController.getPage
);

module.exports = router;
