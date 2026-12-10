const express = require('express');
const router = express.Router();
const TinhController = require('../../controllers/san/tinhController');
const { verifyToken, requireRole } = require('../../middlewares/auth');

// Danh mục tra cứu: đọc công khai, ghi chỉ admin (BE-AUTH-01)
router.get('/', TinhController.getAll);
router.post('/', verifyToken, requireRole('admin'), TinhController.create);
router.put('/:id', verifyToken, requireRole('admin'), TinhController.update);
router.delete('/:id', verifyToken, requireRole('admin'), TinhController.delete);

module.exports = router;
