// src/routes/khachsan/datPhongKSRoutes.js
const express = require('express');
const DatPhongKSController = require('../../controllers/khachsan/datPhongKSController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateHdksMa,
  validateDonCuaKhachSanQuery,
} = require('../../validators/khachhang/datPhongValidator');

const router = express.Router();

// Đơn của khách sạn đang đăng nhập (BE-AUTH-10, SEC-10)
router.use(verifyToken, requireRole('hotel'));

router.get(
  '/',
  validateQuery(validateDonCuaKhachSanQuery),
  DatPhongKSController.getPage
);
router.get(
  '/:hdksMa',
  validateParam('hdksMa', validateHdksMa),
  DatPhongKSController.getChiTiet
);

module.exports = router;
