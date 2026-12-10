const express = require('express');
const router = express.Router();
const Controller = require('../../controllers/san/loaiDichVuKSController');
const { verifyToken, requireRole } = require('../../middlewares/auth');

// Danh mục tra cứu: đọc công khai, ghi chỉ admin (BE-AUTH-01)
router.get('/', Controller.getAll);
router.post('/', verifyToken, requireRole('admin'), Controller.create);
router.put('/:id', verifyToken, requireRole('admin'), Controller.update);
router.delete('/:id', verifyToken, requireRole('admin'), Controller.delete);

module.exports = router;
