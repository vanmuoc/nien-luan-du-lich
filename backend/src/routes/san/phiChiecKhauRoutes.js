// src/routes/san/phiChiecKhauRoutes.js
const express = require('express');
const Controller = require('../../controllers/san/phiChiecKhauController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate, validateParam } = require('../../middlewares/validate');
const { validateCategoryId, validateFeeBody } = require('../../validators/san/phiChiecKhauValidator');

const router = express.Router();
const adminOnly = [verifyToken, requireRole('admin')];

// Cấu hình phí chiết khấu: chỉ admin của sàn (BE-AUTH-01/10)
router.get('/', ...adminOnly, Controller.getTableData);
router.put(
  '/:id/fee',
  ...adminOnly,
  validateParam('id', validateCategoryId),
  validate(validateFeeBody),
  Controller.updateFee
);

module.exports = router;
