// src/routes/khachsan/khuRoutes.js
const express = require('express');
const KhuController = require('../../controllers/khachsan/khuController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const { validateKhuId, validateKhuListQuery, validateKhuBody } = require('../../validators/khachsan/khuValidator');

const router = express.Router();
const hotelOnly = [verifyToken, requireRole('hotel')];
const idParam = validateParam('id', validateKhuId);

// Khu thuộc khách sạn đang đăng nhập: `ks_ma` lấy từ token (BE-AUTH-10)
router.get('/page', ...hotelOnly, validateQuery(validateKhuListQuery), KhuController.getPage);
router.get('/', ...hotelOnly, KhuController.getAll);
router.post('/', ...hotelOnly, validate(validateKhuBody), KhuController.create);
router.put('/:id', ...hotelOnly, idParam, validate(validateKhuBody), KhuController.update);
router.delete('/:id', ...hotelOnly, idParam, KhuController.delete);

module.exports = router;
