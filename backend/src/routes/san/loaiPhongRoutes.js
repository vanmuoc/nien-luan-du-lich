const express = require('express');
const router = express.Router();
const Controller = require('../../controllers/san/loaiPhongController');
const { verifyToken, requireRole } = require('../../middlewares/auth');

// Danh mục tra cứu: đọc công khai, ghi chỉ admin (BE-AUTH-01)
router.get('/', Controller.getAllLoaiPhong);
router.post('/', verifyToken, requireRole('admin'), Controller.createLoaiPhong);
router.put('/:id', verifyToken, requireRole('admin'), Controller.updateLoaiPhong);
router.delete('/:id', verifyToken, requireRole('admin'), Controller.deleteLoaiPhong);

module.exports = router;
