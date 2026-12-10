// src/routes/san/loaiPhongRoutes.js
const express = require('express');
const LoaiPhongController = require('../../controllers/san/loaiPhongController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateLoaiPhongId,
  validateLoaiPhongListQuery,
  validateLoaiPhongCreate,
} = require('../../validators/san/loaiPhongValidator');

const router = express.Router();
const adminOnly = [verifyToken, requireRole('admin')];
const idParam = validateParam('id', validateLoaiPhongId);

// Danh mục tra cứu: đọc công khai, ghi chỉ admin (BE-AUTH-01)
router.get('/', validateQuery(validateLoaiPhongListQuery), LoaiPhongController.getAll);
router.get('/lookup', LoaiPhongController.lookup);
router.get('/:id', idParam, LoaiPhongController.getById);
router.post('/', ...adminOnly, validate(validateLoaiPhongCreate), LoaiPhongController.create);
router.put('/:id', ...adminOnly, idParam, validate(validateLoaiPhongCreate), LoaiPhongController.update);
router.delete('/:id', ...adminOnly, idParam, LoaiPhongController.delete);

module.exports = router;
