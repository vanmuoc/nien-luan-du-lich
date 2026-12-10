const express = require('express');
const router = express.Router();
const Controller = require('../../controllers/khachsan/khachSanController');
const { verifyToken, requireRole } = require('../../middlewares/auth');

// Danh sách khách sạn chỉ dành cho admin (BE-AUTH-10)
router.get('/all', verifyToken, requireRole('admin'), Controller.getAllForAdmin);

module.exports = router;
