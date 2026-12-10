// src/routes/san/loaiDichVuKSRoutes.js
const express = require('express');
const LoaiDichVuKSController = require('../../controllers/san/loaiDichVuKSController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateLoaiDichVuKSId,
  validateLoaiDichVuKSListQuery,
  validateLoaiDichVuKSCreate,
} = require('../../validators/san/loaiDichVuKSValidator');

const router = express.Router();
const adminOnly = [verifyToken, requireRole('admin')];
const idParam = validateParam('id', validateLoaiDichVuKSId);

// Danh mục tra cứu: đọc công khai, ghi chỉ admin (BE-AUTH-01)
router.get('/', validateQuery(validateLoaiDichVuKSListQuery), LoaiDichVuKSController.getAll);
router.get('/lookup', LoaiDichVuKSController.lookup);
router.get('/:id', idParam, LoaiDichVuKSController.getById);
router.post('/', ...adminOnly, validate(validateLoaiDichVuKSCreate), LoaiDichVuKSController.create);
router.put('/:id', ...adminOnly, idParam, validate(validateLoaiDichVuKSCreate), LoaiDichVuKSController.update);
router.delete('/:id', ...adminOnly, idParam, LoaiDichVuKSController.delete);

module.exports = router;
