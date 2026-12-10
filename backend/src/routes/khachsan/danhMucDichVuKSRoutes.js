// src/routes/khachsan/danhMucDichVuKSRoutes.js
const express = require('express');
const DanhMucDichVuKSController = require('../../controllers/khachsan/danhMucDichVuKSController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { createImageUpload, attachUploadedFile } = require('../../middlewares/upload');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateDanhMucDichVuKSId,
  validateDanhMucDichVuKSListQuery,
  validateDanhMucDichVuKSBody,
} = require('../../validators/khachsan/danhMucDichVuKSValidator');

const router = express.Router();
const hotelOnly = [verifyToken, requireRole('hotel')];
const idParam = validateParam('id', validateDanhMucDichVuKSId);
const uploadIcon = createImageUpload('icons', 'icon').single('iconFile');
const attachIcon = attachUploadedFile('icons', 'dmdvks_icon');

// Danh mục dịch vụ thuộc khách sạn đang đăng nhập (BE-AUTH-10)
router.get('/page', ...hotelOnly, validateQuery(validateDanhMucDichVuKSListQuery), DanhMucDichVuKSController.getPage);
router.get('/', ...hotelOnly, DanhMucDichVuKSController.getAll);
router.post('/', ...hotelOnly, uploadIcon, attachIcon, validate(validateDanhMucDichVuKSBody), DanhMucDichVuKSController.create);
router.put('/:id', ...hotelOnly, idParam, uploadIcon, attachIcon, validate(validateDanhMucDichVuKSBody), DanhMucDichVuKSController.update);
router.delete('/:id', ...hotelOnly, idParam, DanhMucDichVuKSController.delete);

module.exports = router;
