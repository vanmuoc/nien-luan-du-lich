const express = require('express');
const router = express.Router();
const TrangThaiSanhController = require('../../controllers/san/trangThaiSanhController');
const { verifyToken, requireRole } = require('../../middlewares/auth');

// Danh mục tra cứu: đọc công khai, ghi chỉ admin (BE-AUTH-01)
router.get('/', TrangThaiSanhController.getAll);
router.post('/', verifyToken, requireRole('admin'), TrangThaiSanhController.create);
router.put('/:id', verifyToken, requireRole('admin'), TrangThaiSanhController.update);
router.delete('/:id', verifyToken, requireRole('admin'), TrangThaiSanhController.delete);

module.exports = router;
