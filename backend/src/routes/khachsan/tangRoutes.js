// src/routes/khachsan/tangRoutes.js
const express = require('express');
const TangController = require('../../controllers/khachsan/tangController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateTangId,
  validateTangListQuery,
  validateTangPageQuery,
  validateTangBody,
  validateTangUpdate,
  validateTangBulk,
  validateTangOrder,
} = require('../../validators/khachsan/tangValidator');

const router = express.Router();
const hotelOnly = [verifyToken, requireRole('hotel')];
const idParam = validateParam('id', validateTangId);

// Tầng thuộc khách sạn đang đăng nhập, đi qua khu (BE-AUTH-10)
router.get('/page', ...hotelOnly, validateQuery(validateTangPageQuery), TangController.getPage);
router.get('/:id', ...hotelOnly, idParam, TangController.getById);
router.get('/', ...hotelOnly, validateQuery(validateTangListQuery), TangController.getAll);
router.post('/', ...hotelOnly, validate(validateTangBody), TangController.create);
router.post('/bulk', ...hotelOnly, validate(validateTangBulk), TangController.createBulk);
router.put('/:id/order', ...hotelOnly, idParam, validate(validateTangOrder), TangController.updateOrder);
router.put('/:id', ...hotelOnly, idParam, validate(validateTangUpdate), TangController.update);
router.delete('/:id', ...hotelOnly, idParam, TangController.delete);

module.exports = router;
