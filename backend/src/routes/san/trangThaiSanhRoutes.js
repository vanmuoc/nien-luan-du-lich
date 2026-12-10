// src/routes/san/trangThaiSanhRoutes.js
const express = require('express');
const TrangThaiSanhController = require('../../controllers/san/trangThaiSanhController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateTrangThaiSanhId,
  validateTrangThaiSanhListQuery,
  validateTrangThaiSanhCreate,
} = require('../../validators/san/trangThaiSanhValidator');

const router = express.Router();
const adminOnly = [verifyToken, requireRole('admin')];
const idParam = validateParam('id', validateTrangThaiSanhId);

// Danh mục tra cứu: đọc công khai, ghi chỉ admin (BE-AUTH-01)
router.get('/', validateQuery(validateTrangThaiSanhListQuery), TrangThaiSanhController.getAll);
router.get('/lookup', TrangThaiSanhController.lookup);
router.get('/:id', idParam, TrangThaiSanhController.getById);
router.post('/', ...adminOnly, validate(validateTrangThaiSanhCreate), TrangThaiSanhController.create);
router.put('/:id', ...adminOnly, idParam, validate(validateTrangThaiSanhCreate), TrangThaiSanhController.update);
router.delete('/:id', ...adminOnly, idParam, TrangThaiSanhController.delete);

module.exports = router;
