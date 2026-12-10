// src/routes/san/trangThaiDonRoutes.js
const express = require('express');
const TrangThaiDonController = require('../../controllers/san/trangThaiDonController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateTrangThaiDonId,
  validateTrangThaiDonListQuery,
  validateTrangThaiDonCreate,
} = require('../../validators/san/trangThaiDonValidator');

const router = express.Router();
const adminOnly = [verifyToken, requireRole('admin')];
const idParam = validateParam('id', validateTrangThaiDonId);

// Danh mục tra cứu: đọc công khai, ghi chỉ admin (BE-AUTH-01)
router.get('/', validateQuery(validateTrangThaiDonListQuery), TrangThaiDonController.getAll);
router.get('/lookup', TrangThaiDonController.lookup);
router.get('/:id', idParam, TrangThaiDonController.getById);
router.post('/', ...adminOnly, validate(validateTrangThaiDonCreate), TrangThaiDonController.create);
router.put('/:id', ...adminOnly, idParam, validate(validateTrangThaiDonCreate), TrangThaiDonController.update);
router.delete('/:id', ...adminOnly, idParam, TrangThaiDonController.delete);

module.exports = router;
