// src/routes/khachsan/taiKhoanNhanTienRoutes.js
const express = require('express');
const TaiKhoanNhanTienController = require('../../controllers/khachsan/taiKhoanNhanTienController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateNhgMa,
  validateTaiKhoanNhanTienQuery,
  validateTaiKhoanNhanTienCreate,
  validateTaiKhoanNhanTienUpdate,
  validateWebhookSecretBody,
} = require('../../validators/khachsan/taiKhoanNhanTienValidator');

const router = express.Router();

// Chỉ khách sạn đang đăng nhập; `ks_ma` lấy từ token (BE-AUTH-10, SEC-10)
router.use(verifyToken, requireRole('hotel'));

const nhgMaParam = validateParam('nhgMa', validateNhgMa);

router.get('/', validateQuery(validateTaiKhoanNhanTienQuery), TaiKhoanNhanTienController.getPage);
router.post('/', validate(validateTaiKhoanNhanTienCreate), TaiKhoanNhanTienController.create);

// Đặt mặc định / lưu secret: hai thao tác riêng, không lẫn với sửa số tài khoản
router.put('/:nhgMa/mac-dinh', nhgMaParam, TaiKhoanNhanTienController.datMacDinh);
router.put(
  '/:nhgMa/secret',
  nhgMaParam,
  validate(validateWebhookSecretBody),
  TaiKhoanNhanTienController.luuSecret
);

router.get('/:nhgMa', nhgMaParam, TaiKhoanNhanTienController.getById);
router.put(
  '/:nhgMa',
  nhgMaParam,
  validate(validateTaiKhoanNhanTienUpdate),
  TaiKhoanNhanTienController.update
);
router.delete('/:nhgMa', nhgMaParam, TaiKhoanNhanTienController.remove);

module.exports = router;
