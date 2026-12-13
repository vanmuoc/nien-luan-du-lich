// src/routes/khachsan/thongBaoKSRoutes.js
const express = require('express');
const ThongBaoKSController = require('../../controllers/khachsan/thongBaoKSController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateThongBaoKSId,
  validateThongBaoKSListQuery,
} = require('../../validators/khachsan/thongBaoKSValidator');

const router = express.Router();
const idParam = validateParam('id', validateThongBaoKSId);

router.use(verifyToken, requireRole('hotel'));

router.get('/', validateQuery(validateThongBaoKSListQuery), ThongBaoKSController.getPage);
// Đặt trước '/:id' để không bị hiểu là mã thông báo.
router.get('/chua-doc', ThongBaoKSController.getUnreadCount);
router.patch('/da-xem-tat-ca', ThongBaoKSController.markAllRead);
router.get('/:id', idParam, ThongBaoKSController.getById);
router.patch('/:id/da-xem', idParam, ThongBaoKSController.markRead);

module.exports = router;
