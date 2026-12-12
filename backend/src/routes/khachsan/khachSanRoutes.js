// src/routes/khachsan/khachSanRoutes.js
const express = require('express');
const Controller = require('../../controllers/khachsan/khachSanController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validateQuery } = require('../../middlewares/validate');
const {
  validateKhachSanListQuery,
  validateKhachSanLookupQuery,
} = require('../../validators/khachsan/khachSanValidator');

const router = express.Router();
const adminOnly = [verifyToken, requireRole('admin')];

// Bảng tra cứu khách sạn theo xã cho bộ lọc - admin (BE-AUTH-10)
router.get(
  '/lookup',
  ...adminOnly,
  validateQuery(validateKhachSanLookupQuery),
  Controller.lookup
);

// Danh sách khách sạn chỉ dành cho admin (BE-AUTH-10)
router.get(
  '/all',
  ...adminOnly,
  validateQuery(validateKhachSanListQuery),
  Controller.getAllForAdmin
);

module.exports = router;
