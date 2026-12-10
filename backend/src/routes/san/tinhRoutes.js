// src/routes/san/tinhRoutes.js
const express = require('express');
const TinhController = require('../../controllers/san/tinhController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateTinhId,
  validateTinhListQuery,
  validateTinhCreate,
  validateTinhUpdate,
} = require('../../validators/san/tinhValidator');

const router = express.Router();
const adminOnly = [verifyToken, requireRole('admin')];
const idParam = validateParam('id', validateTinhId);

// Danh mục tra cứu: đọc công khai, ghi chỉ admin (BE-AUTH-01)
router.get('/', validateQuery(validateTinhListQuery), TinhController.getAll);
router.get('/lookup', TinhController.lookup);
router.get('/:id', idParam, TinhController.getById);
router.post('/', ...adminOnly, validate(validateTinhCreate), TinhController.create);
router.put('/:id', ...adminOnly, idParam, validate(validateTinhUpdate), TinhController.update);
router.delete('/:id', ...adminOnly, idParam, TinhController.delete);

module.exports = router;
