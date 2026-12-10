const express = require('express');
const router = express.Router();
const Controller = require('../../controllers/khachsan/khuController');
const { verifyToken, requireRole } = require('../../middlewares/auth');

// Khu thuộc khách sạn đang đăng nhập (BE-AUTH-10)
router.get('/', verifyToken, requireRole('hotel'), Controller.getAll);
router.post('/', verifyToken, requireRole('hotel'), Controller.create);
router.put('/:id', verifyToken, requireRole('hotel'), Controller.update);
router.delete('/:id', verifyToken, requireRole('hotel'), Controller.delete);

module.exports = router;
