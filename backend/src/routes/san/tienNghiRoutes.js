// src/routes/san/tienNghiRoutes.js
const express = require('express');
const TienNghiController = require('../../controllers/san/tienNghiController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateTienNghiId,
  validateTienNghiListQuery,
  validateTienNghiCreate,
} = require('../../validators/san/tienNghiValidator');

const router = express.Router();
const adminOnly = [verifyToken, requireRole('admin')];
const idParam = validateParam('id', validateTienNghiId);

// Danh mục tra cứu: đọc công khai, ghi chỉ admin (BE-AUTH-01)
router.get('/', validateQuery(validateTienNghiListQuery), TienNghiController.getAll);
router.get('/lookup', TienNghiController.lookup);
router.get('/:id', idParam, TienNghiController.getById);
router.post('/', ...adminOnly, validate(validateTienNghiCreate), TienNghiController.create);
router.put('/:id', ...adminOnly, idParam, validate(validateTienNghiCreate), TienNghiController.update);
router.delete('/:id', ...adminOnly, idParam, TienNghiController.delete);

module.exports = router;
