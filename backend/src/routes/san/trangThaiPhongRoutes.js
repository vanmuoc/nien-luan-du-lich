const express = require('express');
const router = express.Router();
const TrangThaiPhongController = require('../../controllers/san/trangThaiPhongController');
const { verifyToken, requireRole } = require('../../middlewares/auth');

// Danh mục tra cứu: đọc công khai, ghi chỉ admin (BE-AUTH-01)
router.get('/', TrangThaiPhongController.getAll);
router.post('/', verifyToken, requireRole('admin'), TrangThaiPhongController.create);
router.put('/:id', verifyToken, requireRole('admin'), TrangThaiPhongController.update);
router.delete('/:id', verifyToken, requireRole('admin'), TrangThaiPhongController.delete);

module.exports = router;
