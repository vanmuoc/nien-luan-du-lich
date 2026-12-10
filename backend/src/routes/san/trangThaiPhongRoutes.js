// src/routes/san/trangThaiPhongRoutes.js
const express = require('express');
const TrangThaiPhongController = require('../../controllers/san/trangThaiPhongController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateTrangThaiPhongId,
  validateTrangThaiPhongListQuery,
  validateTrangThaiPhongCreate,
} = require('../../validators/san/trangThaiPhongValidator');

const router = express.Router();
const adminOnly = [verifyToken, requireRole('admin')];
const idParam = validateParam('id', validateTrangThaiPhongId);

// Danh mục tra cứu: đọc công khai, ghi chỉ admin (BE-AUTH-01)
router.get('/', validateQuery(validateTrangThaiPhongListQuery), TrangThaiPhongController.getAll);
router.get('/lookup', TrangThaiPhongController.lookup);
router.get('/:id', idParam, TrangThaiPhongController.getById);
router.post('/', ...adminOnly, validate(validateTrangThaiPhongCreate), TrangThaiPhongController.create);
router.put('/:id', ...adminOnly, idParam, validate(validateTrangThaiPhongCreate), TrangThaiPhongController.update);
router.delete('/:id', ...adminOnly, idParam, TrangThaiPhongController.delete);

module.exports = router;
