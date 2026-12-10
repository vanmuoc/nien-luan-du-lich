// src/routes/san/khungGioRoutes.js
const express = require('express');
const KhungGioController = require('../../controllers/san/khungGioController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateKhungGioId,
  validateKhungGioListQuery,
  validateKhungGioBody,
} = require('../../validators/san/khungGioValidator');

const router = express.Router();
const hotelOnly = [verifyToken, requireRole('hotel')];
const idParam = validateParam('id', validateKhungGioId);

// Khung giờ thuộc về khách sạn đang đăng nhập (BE-AUTH-10)
router.get('/page', ...hotelOnly, validateQuery(validateKhungGioListQuery), KhungGioController.getPage);
router.get('/', ...hotelOnly, KhungGioController.getAll);
router.post('/', ...hotelOnly, validate(validateKhungGioBody), KhungGioController.create);
router.put('/:id', ...hotelOnly, idParam, validate(validateKhungGioBody), KhungGioController.update);
router.delete('/:id', ...hotelOnly, idParam, KhungGioController.delete);

module.exports = router;
