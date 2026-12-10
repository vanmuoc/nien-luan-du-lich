// src/routes/khachsan/giaPhongRoutes.js
const express = require('express');
const GiaPhongController = require('../../controllers/khachsan/giaPhongController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate, validateQuery } = require('../../middlewares/validate');
const {
  validateCauHinhQuery,
  validateDeleteQuery,
  validateMacDinhBody,
  validateDotGiaBody,
} = require('../../validators/khachsan/giaPhongValidator');

const router = express.Router();
const hotelOnly = [verifyToken, requireRole('hotel')];

// Bảng giá thuộc khách sạn đang đăng nhập (BE-AUTH-10)
router.get('/cau-hinh', ...hotelOnly, validateQuery(validateCauHinhQuery), GiaPhongController.getCauHinhGia);
router.post('/mac-dinh', ...hotelOnly, validate(validateMacDinhBody), GiaPhongController.saveGiaMacDinh);
router.post('/dot-gia', ...hotelOnly, validate(validateDotGiaBody), GiaPhongController.saveDotGia);
router.delete('/dot-gia', ...hotelOnly, validateQuery(validateDeleteQuery), GiaPhongController.deleteDotGia);

module.exports = router;
