// src/routes/san/trangThaiLichTrinhRoutes.js
const express = require('express');
const TrangThaiLichTrinhController = require('../../controllers/san/trangThaiLichTrinhController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { createImageUpload, attachUploadedFile } = require('../../middlewares/upload');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateTrangThaiLichTrinhId,
  validateTrangThaiLichTrinhListQuery,
  validateTrangThaiLichTrinhCreate,
} = require('../../validators/san/trangThaiLichTrinhValidator');

const router = express.Router();
const adminOnly = [verifyToken, requireRole('admin')];
const idParam = validateParam('id', validateTrangThaiLichTrinhId);
const uploadIcon = createImageUpload('icons', 'icon').single('icon');
const attachIcon = attachUploadedFile('icons', 'ttlt_icon');

// Danh mục tra cứu: đọc công khai, ghi chỉ admin (BE-AUTH-01)
router.get('/', validateQuery(validateTrangThaiLichTrinhListQuery), TrangThaiLichTrinhController.getAll);
router.get('/lookup', TrangThaiLichTrinhController.lookup);
router.get('/:id', idParam, TrangThaiLichTrinhController.getById);
router.post('/', ...adminOnly, uploadIcon, attachIcon, validate(validateTrangThaiLichTrinhCreate), TrangThaiLichTrinhController.create);
router.put('/:id', ...adminOnly, idParam, uploadIcon, attachIcon, validate(validateTrangThaiLichTrinhCreate), TrangThaiLichTrinhController.update);
router.delete('/:id', ...adminOnly, idParam, TrangThaiLichTrinhController.delete);

module.exports = router;
