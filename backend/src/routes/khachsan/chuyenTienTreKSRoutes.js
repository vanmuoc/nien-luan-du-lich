// src/routes/khachsan/chuyenTienTreKSRoutes.js
const express = require('express');
const Controller = require('../../controllers/khachsan/chuyenTienTreKSController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateLttMa,
  validateChuyenTienTreQuery,
  validateXuLyBody,
} = require('../../validators/khachsan/chuyenTienTreKSValidator');

const router = express.Router();

// Chỉ khách sạn đang đăng nhập; `ks_ma` lấy từ token (BE-AUTH-10, SEC-10, TT-14)
router.use(verifyToken, requireRole('hotel'));

const lttMaParam = validateParam('lttMa', validateLttMa);

// `/tong-hop` phải khai báo trước `/:lttMa` để không bị bắt như một mã thanh toán
router.get('/tong-hop', Controller.getTongHop);
router.get('/', validateQuery(validateChuyenTienTreQuery), Controller.getPage);
router.patch('/:lttMa', lttMaParam, validate(validateXuLyBody), Controller.danhDauXuLy);

module.exports = router;
