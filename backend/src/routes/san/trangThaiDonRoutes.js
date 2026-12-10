const express = require('express');
const router = express.Router();
const TrangThaiDonController = require('../../controllers/san/trangThaiDonController');
const { verifyToken, requireRole } = require('../../middlewares/auth');

// Danh mục tra cứu: đọc công khai, ghi chỉ admin (BE-AUTH-01)
router.get('/', TrangThaiDonController.getAll);
router.post('/', verifyToken, requireRole('admin'), TrangThaiDonController.create);
router.put('/:id', verifyToken, requireRole('admin'), TrangThaiDonController.update);
router.delete('/:id', verifyToken, requireRole('admin'), TrangThaiDonController.delete);

module.exports = router;
