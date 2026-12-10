// src/routes/san/nganhDichVuRoutes.js
const express = require('express');
const Controller = require('../../controllers/san/nganhDichVuController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate, validateParam } = require('../../middlewares/validate');
const {
  validateNganhDichVuId,
  validateNganhDichVuBody,
} = require('../../validators/san/nganhDichVuValidator');

const router = express.Router();
const adminOnly = [verifyToken, requireRole('admin')];
const idParam = validateParam('id', validateNganhDichVuId);

// Tra cứu công khai (dùng cho form chọn ngành hàng của phòng)
router.get('/leaf', Controller.getLeafNodes);
router.get('/lookup', Controller.lookup);

// Cây ngành hàng + phí: chỉ admin (dữ liệu cấu hình của sàn)
router.get('/', ...adminOnly, Controller.getTree);
router.get('/:id', idParam, Controller.getById);

// Ghi dữ liệu: chỉ admin (BE-AUTH-01)
router.post('/', ...adminOnly, validate(validateNganhDichVuBody), Controller.create);
router.put('/:id', ...adminOnly, idParam, validate(validateNganhDichVuBody), Controller.update);
router.delete('/:id', ...adminOnly, idParam, Controller.delete);

module.exports = router;
