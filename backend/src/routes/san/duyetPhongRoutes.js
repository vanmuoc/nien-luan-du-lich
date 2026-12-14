// src/routes/san/duyetPhongRoutes.js
const express = require('express');
const Controller = require('../../controllers/san/duyetPhongController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validatePhongId,
  validateDuyetPhongListQuery,
  validateDuyetPhongBody,
} = require('../../validators/san/duyetPhongValidator');

const router = express.Router();
const adminOnly = [verifyToken, requireRole('admin')];
const idParam = validateParam('id', validatePhongId);

// Toàn bộ endpoint duyệt phòng chỉ dành cho admin (BE-AUTH-10)
router.get('/', ...adminOnly, validateQuery(validateDuyetPhongListQuery), Controller.getAll);
router.get('/:id/chi-tiet', ...adminOnly, idParam, Controller.getDetail);
router.put(
  '/:id/status',
  ...adminOnly,
  idParam,
  validate(validateDuyetPhongBody),
  Controller.updateStatus
);

module.exports = router;
