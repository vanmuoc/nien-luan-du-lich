const express = require('express');
const router = express.Router();
const Controller = require('../../controllers/khachsan/tangController');
const { verifyToken, requireRole } = require('../../middlewares/auth');

// Tầng thuộc khách sạn đang đăng nhập (BE-AUTH-10)
router.get('/', verifyToken, requireRole('hotel'), Controller.getAll);
router.post('/', verifyToken, requireRole('hotel'), Controller.create);
router.post('/bulk', verifyToken, requireRole('hotel'), Controller.createBulk);
router.put('/:id/order', verifyToken, requireRole('hotel'), Controller.updateOrder);
router.put('/:id', verifyToken, requireRole('hotel'), Controller.update);
router.delete('/:id', verifyToken, requireRole('hotel'), Controller.delete);

module.exports = router;
