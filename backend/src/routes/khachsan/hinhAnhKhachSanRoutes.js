// src/routes/khachsan/hinhAnhKhachSanRoutes.js
const express = require('express');
const Controller = require('../../controllers/khachsan/hinhAnhKhachSanController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { createImageListHandler } = require('../../middlewares/upload');
const { validate, validateParam } = require('../../middlewares/validate');
const {
  validateImageId,
  validateAddBody,
  validateUpdateBody,
  validateOrderBody,
} = require('../../validators/khachsan/hinhAnhKhachSanValidator');

const router = express.Router();
const hotelOnly = [verifyToken, requireRole('hotel')];
// `createImageListHandler` dọn file đã ghi nếu multer báo lỗi (BE-UP-05).
const uploadImages = createImageListHandler('hinhanh_khachsan', 'haks', 10);
const idParam = validateParam('id', validateImageId);

// Route cố định phải đặt trước route có `:id`
router.put('/order', ...hotelOnly, validate(validateOrderBody), Controller.updateOrder);
router.get('/', ...hotelOnly, Controller.getAll);
router.post('/', ...hotelOnly, uploadImages, validate(validateAddBody), Controller.addImages);
router.put('/:id', ...hotelOnly, idParam, validate(validateUpdateBody), Controller.update);
router.delete('/:id', ...hotelOnly, idParam, Controller.remove);

module.exports = router;
