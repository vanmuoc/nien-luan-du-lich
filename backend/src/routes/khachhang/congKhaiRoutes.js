// src/routes/khachhang/congKhaiRoutes.js
const express = require('express');
const router = express.Router();

const CongKhaiController = require('../../controllers/khachhang/congKhaiController');
const DanhGiaController = require('../../controllers/khachhang/danhGiaController');
const { validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validatePhongCongKhaiListQuery,
  validatePhongMaParam,
  validateKsMaParam,
  validateChiTietPhongQuery,
  validateDichVuKhachSanQuery,
  validateDiemDenQuery,
} = require('../../validators/khachhang/congKhaiValidator');
const { validateDanhGiaCongKhaiQuery } = require('../../validators/khachhang/danhGiaValidator');

// Công khai — không cần đăng nhập (UC-KH-PHONG-01, UC-KH-KHACHSAN-01)
router.get(
  '/phong',
  validateQuery(validatePhongCongKhaiListQuery),
  CongKhaiController.getDanhSachPhong
);
// Gợi ý điểm đến cho thanh tìm kiếm phòng (UC-KH-TIMKIEM-01)
router.get(
  '/diem-den',
  validateQuery(validateDiemDenQuery),
  CongKhaiController.getDiemDen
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
// Tab “Dịch vụ” của trang khách sạn, phân trang phía server (UC-KH-KHACHSAN-01 §4).
router.get(
  '/khachsan/:ksMa/dich-vu',
  validateParam('ksMa', validateKsMaParam),
  validateQuery(validateDichVuKhachSanQuery),
  CongKhaiController.getDichVuKhachSan
);

// Nhận xét công khai của phòng / khách sạn (UC-KH-DANHGIA-02)
router.get(
  '/phong/:phongMa/danh-gia',
  validateParam('phongMa', validatePhongMaParam),
  validateQuery(validateDanhGiaCongKhaiQuery),
  DanhGiaController.getPhongCongKhai
);
router.get(
  '/khachsan/:ksMa/danh-gia',
  validateParam('ksMa', validateKsMaParam),
  validateQuery(validateDanhGiaCongKhaiQuery),
  DanhGiaController.getKhachSanCongKhai
);

module.exports = router;
