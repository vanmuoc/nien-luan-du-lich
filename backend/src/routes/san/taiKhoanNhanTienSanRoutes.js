// src/routes/san/taiKhoanNhanTienSanRoutes.js
const express = require('express');
const Controller = require('../../controllers/san/taiKhoanNhanTienSanController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateNhgMa,
  validateWebhookSecretBody,
  validateTaiKhoanNhanTienSanQuery,
  validateTaiKhoanNhanTienSanCreate,
  validateTaiKhoanNhanTienSanUpdate,
} = require('../../validators/san/taiKhoanNhanTienSanValidator');

const router = express.Router();

// Chỉ quản trị sàn; `stmdtl_ma` lấy từ token (BE-AUTH-10, SEC-10)
router.use(verifyToken, requireRole('admin'));

const nhgMaParam = validateParam('nhgMa', validateNhgMa);

router.get('/', validateQuery(validateTaiKhoanNhanTienSanQuery), Controller.getPage);
router.post('/', validate(validateTaiKhoanNhanTienSanCreate), Controller.create);

// Đặt trước `/:nhgMa` để không bị hiểu là mã ngân hàng
router.put('/:nhgMa/mac-dinh', nhgMaParam, Controller.datMacDinh);
router.put(
  '/:nhgMa/secret',
  nhgMaParam,
  validate(validateWebhookSecretBody),
  Controller.luuSecret
);

router.get('/:nhgMa', nhgMaParam, Controller.getById);
router.put('/:nhgMa', nhgMaParam, validate(validateTaiKhoanNhanTienSanUpdate), Controller.update);
router.delete('/:nhgMa', nhgMaParam, Controller.remove);

module.exports = router;
