// src/routes/san/nganHangRoutes.js
const express = require('express');
const NganHangController = require('../../controllers/san/nganHangController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { createImageUpload, attachUploadedFile } = require('../../middlewares/upload');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateNganHangId,
  validateNganHangListQuery,
  validateNganHangCreate,
} = require('../../validators/san/nganHangValidator');

const router = express.Router();
const adminOnly = [verifyToken, requireRole('admin')];
const idParam = validateParam('id', validateNganHangId);
const uploadLogo = createImageUpload('logos', 'logo').single('logo');
const attachLogo = attachUploadedFile('logos', 'nhg_logo');

// Danh mục tra cứu: đọc công khai, ghi chỉ admin (BE-AUTH-01)
router.get('/', validateQuery(validateNganHangListQuery), NganHangController.getAll);
router.get('/lookup', NganHangController.lookup);
router.get('/:id', idParam, NganHangController.getById);
router.post('/', ...adminOnly, uploadLogo, attachLogo, validate(validateNganHangCreate), NganHangController.create);
router.put('/:id', ...adminOnly, idParam, uploadLogo, attachLogo, validate(validateNganHangCreate), NganHangController.update);
router.delete('/:id', ...adminOnly, idParam, NganHangController.delete);

module.exports = router;
