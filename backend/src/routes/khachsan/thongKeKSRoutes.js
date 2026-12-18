// src/routes/khachsan/thongKeKSRoutes.js
const express = require('express');
const ThongKeKSController = require('../../controllers/khachsan/thongKeKSController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validateQuery } = require('../../middlewares/validate');
const {
  validateDoanhThuTongQuanQuery,
  validateDoanhThuThoiGianQuery,
  validateDoanhThuNhomQuery,
} = require('../../validators/khachsan/thongKeKSValidator');

const router = express.Router();

// Chỉ khách sạn đang đăng nhập; `ks_ma` lấy từ token (BE-AUTH-10, SEC-10).
router.use(verifyToken, requireRole('hotel'));

router.get(
  '/doanh-thu/tong-quan',
  validateQuery(validateDoanhThuTongQuanQuery),
  ThongKeKSController.getDoanhThuTongQuan
);
router.get(
  '/doanh-thu/theo-thoi-gian',
  validateQuery(validateDoanhThuThoiGianQuery),
  ThongKeKSController.getDoanhThuTheoThoiGian
);
router.get(
  '/doanh-thu/theo-nhom',
  validateQuery(validateDoanhThuNhomQuery),
  ThongKeKSController.getDoanhThuTheoNhom
);

router.get('/loc-danh-gia', ThongKeKSController.getBoLocDanhGia);

module.exports = router;
