// src/routes/khachsan/maGiamGiaKhachSanRoutes.js
const express = require('express');
const MaGiamGiaKhachSanController = require('../../controllers/khachsan/maGiamGiaKhachSanController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { createImageUpload, attachUploadedFile } = require('../../middlewares/upload');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateMaGiamGiaKhachSanId,
  validateListQuery,
  validateBody,
} = require('../../validators/khachsan/maGiamGiaKhachSanValidator');

const router = express.Router();
const hotelOnly = [verifyToken, requireRole('hotel')];
const idParam = validateParam('id', validateMaGiamGiaKhachSanId);
const uploadImage = createImageUpload('vouchers', 'voucher-ks').single('image');
const attachImage = attachUploadedFile('vouchers', 'mgg_ks_hinhanh');

// Mã giảm giá của khách sạn đang đăng nhập (BE-AUTH-10)
router.get('/', ...hotelOnly, validateQuery(validateListQuery), MaGiamGiaKhachSanController.getAll);
router.post(
  '/',
  ...hotelOnly,
  uploadImage,
  attachImage,
  validate(validateBody),
  MaGiamGiaKhachSanController.create
);
router.put(
  '/:id',
  ...hotelOnly,
  idParam,
  uploadImage,
  attachImage,
  validate(validateBody),
  MaGiamGiaKhachSanController.update
);
router.delete('/:id', ...hotelOnly, idParam, MaGiamGiaKhachSanController.delete);

module.exports = router;
