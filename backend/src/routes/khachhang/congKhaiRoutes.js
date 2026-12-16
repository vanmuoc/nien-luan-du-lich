// src/routes/khachhang/congKhaiRoutes.js
const express = require('express');
const router = express.Router();

const CongKhaiController = require('../../controllers/khachhang/congKhaiController');
const { validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validatePhongCongKhaiListQuery,
  validatePhongMaParam,
  validateKsMaParam,
  validateChiTietPhongQuery,
} = require('../../validators/khachhang/congKhaiValidator');

// Công khai — không cần đăng nhập (UC-KH-PHONG-01, UC-KH-KHACHSAN-01)
router.get(
  '/phong',
  validateQuery(validatePhongCongKhaiListQuery),
  CongKhaiController.getDanhSachPhong
);
router.get(
  '/phong/:phongMa',
  validateParam('phongMa', validatePhongMaParam),
  validateQuery(validateChiTietPhongQuery),
  CongKhaiController.getChiTietPhong
);
router.get(
  '/khachsan/:ksMa',
  validateParam('ksMa', validateKsMaParam),
  CongKhaiController.getChiTietKhachSan
);

module.exports = router;
