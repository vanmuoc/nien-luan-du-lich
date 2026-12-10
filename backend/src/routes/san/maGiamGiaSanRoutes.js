// src/routes/san/maGiamGiaSanRoutes.js
const express = require('express');
const MaGiamGiaSanController = require('../../controllers/san/maGiamGiaSanController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { createImageUpload, attachUploadedFile } = require('../../middlewares/upload');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateVoucherId,
  validateVoucherListQuery,
  validateVoucherBody,
} = require('../../validators/san/maGiamGiaSanValidator');

const router = express.Router();
const adminOnly = [verifyToken, requireRole('admin')];
const idParam = validateParam('id', validateVoucherId);

// Ảnh voucher: field `image` (giữ tương thích form cũ), lưu vào public/uploads/vouchers
const uploadImage = createImageUpload('vouchers', 'voucher').single('image');
const attachImage = attachUploadedFile('vouchers', 'mgg_san_hinhanh');

router.get('/', validateQuery(validateVoucherListQuery), MaGiamGiaSanController.getAll);
router.get('/:id', idParam, MaGiamGiaSanController.getById);
router.post(
  '/',
  ...adminOnly,
  uploadImage,
  attachImage,
  validate((body) => validateVoucherBody(body, { requireName: true })),
  MaGiamGiaSanController.create
);
router.put(
  '/:id',
  ...adminOnly,
  idParam,
  uploadImage,
  attachImage,
  validate((body) => validateVoucherBody(body, { requireName: false })),
  MaGiamGiaSanController.update
);
router.delete('/:id', ...adminOnly, idParam, MaGiamGiaSanController.delete);

module.exports = router;
