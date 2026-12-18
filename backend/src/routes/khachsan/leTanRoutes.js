// src/routes/khachsan/leTanRoutes.js
const express = require('express');
const CheckinKSController = require('../../controllers/khachsan/checkinKSController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validateQuery } = require('../../middlewares/validate');
const { validateLeTanQuery } = require('../../validators/khachsan/checkinKSValidator');

const router = express.Router();

// Lễ tân chỉ dành cho khách sạn đang đăng nhập (BE-AUTH-01, BE-AUTH-10).
router.use(verifyToken, requireRole('hotel'));

router.get('/', validateQuery(validateLeTanQuery), CheckinKSController.getPage);

module.exports = router;
