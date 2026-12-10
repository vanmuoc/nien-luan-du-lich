const express = require('express');
const router = express.Router();
const Controller = require('../../controllers/san/duyetPhongController');
const { verifyToken, requireRole } = require('../../middlewares/auth');

// Toàn bộ endpoint duyệt phòng chỉ dành cho admin (BE-AUTH-10)
router.get('/', verifyToken, requireRole('admin'), Controller.getAll);
router.put('/:id/status', verifyToken, requireRole('admin'), Controller.updateStatus);

module.exports = router;
