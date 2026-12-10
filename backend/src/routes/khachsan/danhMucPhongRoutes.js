// src/routes/khachsan/danhMucPhongRoutes.js
const express = require('express');
const DanhMucPhongController = require('../../controllers/khachsan/danhMucPhongController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { createImageUpload, attachUploadedFile } = require('../../middlewares/upload');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateDanhMucPhongId,
  validateDanhMucPhongListQuery,
  validateDanhMucPhongBody,
} = require('../../validators/khachsan/danhMucPhongValidator');

const router = express.Router();
const hotelOnly = [verifyToken, requireRole('hotel')];
const idParam = validateParam('id', validateDanhMucPhongId);
const uploadIcon = createImageUpload('icons', 'icon').single('iconFile');
const attachIcon = attachUploadedFile('icons', 'dmp_icon');

// Danh mục phòng thuộc khách sạn đang đăng nhập (BE-AUTH-10)
router.get('/page', ...hotelOnly, validateQuery(validateDanhMucPhongListQuery), DanhMucPhongController.getPage);
router.get('/', ...hotelOnly, DanhMucPhongController.getAll);
router.post('/', ...hotelOnly, uploadIcon, attachIcon, validate(validateDanhMucPhongBody), DanhMucPhongController.create);
router.put('/:id', ...hotelOnly, idParam, uploadIcon, attachIcon, validate(validateDanhMucPhongBody), DanhMucPhongController.update);
router.delete('/:id', ...hotelOnly, idParam, DanhMucPhongController.delete);

module.exports = router;
