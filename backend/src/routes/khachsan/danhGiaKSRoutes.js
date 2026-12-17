// src/routes/khachsan/danhGiaKSRoutes.js
const express = require('express');
const DanhGiaKSController = require('../../controllers/khachsan/danhGiaKSController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const { validateHdksMa } = require('../../validators/khachhang/datPhongValidator');
const {
  validateLoaiDanhGia,
  validateLoaiTieuChi,
  validateMaDoiTuong,
  validateDanhGiaKSQuery,
  validatePhanHoiBody,
} = require('../../validators/khachsan/danhGiaKSValidator');

const router = express.Router();

// Nhận xét của chính khách sạn đang đăng nhập (BE-AUTH-10, SEC-10)
router.use(verifyToken, requireRole('hotel'));

router.get('/tong-quan', DanhGiaKSController.getTongQuan);
router.get('/', validateQuery(validateDanhGiaKSQuery), DanhGiaKSController.getPage);

// Phản hồi nhận xét vệ sinh/phục vụ — đặt TRƯỚC route 4 đoạn chung bên dưới,
// nếu không `tieu-chi` sẽ bị hiểu là `:loai` và trả 422.
router.put(
  '/tieu-chi/:hdksMa/:loai/phan-hoi',
  validateParam('hdksMa', validateHdksMa),
  validateParam('loai', validateLoaiTieuChi),
  validate(validatePhanHoiBody),
  DanhGiaKSController.phanHoiTieuChi
);

// Phản hồi nhận xét phòng/dịch vụ — một lần/nhận xét (UC-KS-DANHGIA-02)
router.put(
  '/:loai/:hdksMa/:maDoiTuong/phan-hoi',
  validateParam('loai', validateLoaiDanhGia),
  validateParam('hdksMa', validateHdksMa),
  validateParam('maDoiTuong', validateMaDoiTuong),
  validate(validatePhanHoiBody),
  DanhGiaKSController.phanHoi
);

module.exports = router;
