const express = require('express');
const router = express.Router();
const XaController = require('../../controllers/san/xaController');
const { verifyToken, requireRole } = require('../../middlewares/auth');

// Danh mục tra cứu: đọc công khai, ghi chỉ admin (BE-AUTH-01)
router.get('/', XaController.getAll);
router.post('/', verifyToken, requireRole('admin'), XaController.create);
router.put('/:id', verifyToken, requireRole('admin'), XaController.update);
router.delete('/:id', verifyToken, requireRole('admin'), XaController.delete);

module.exports = router;
