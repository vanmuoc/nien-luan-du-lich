const express = require('express');
const router = express.Router();
const Controller = require('../../controllers/khachsan/giaPhongController');
const { verifyToken, requireRole } = require('../../middlewares/auth');

// Bảng giá thuộc khách sạn đang đăng nhập (BE-AUTH-10)
router.get('/cau-hinh', verifyToken, requireRole('hotel'), Controller.getCauHinhGia);
router.post('/mac-dinh', verifyToken, requireRole('hotel'), Controller.saveGiaMacDinh);
router.post('/dot-gia', verifyToken, requireRole('hotel'), Controller.saveDotGia);
router.delete('/dot-gia', verifyToken, requireRole('hotel'), Controller.deleteDotGia);

module.exports = router;
