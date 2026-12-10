const express = require('express');
const router = express.Router();
const Controller = require('../../controllers/san/tienNghiController');
const { verifyToken, requireRole } = require('../../middlewares/auth');

// Danh mục tra cứu: đọc công khai, ghi chỉ admin (BE-AUTH-01)
router.get('/', Controller.getAllTienNghi);
router.post('/', verifyToken, requireRole('admin'), Controller.createTienNghi);
router.put('/:id', verifyToken, requireRole('admin'), Controller.updateTienNghi);
router.delete('/:id', verifyToken, requireRole('admin'), Controller.deleteTienNghi);

module.exports = router;
