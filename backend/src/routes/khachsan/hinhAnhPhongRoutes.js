// src/routes/khachsan/hinhAnhPhongRoutes.js
const express = require('express');
const Controller = require('../../controllers/khachsan/hinhAnhPhongController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { createImageUpload } = require('../../middlewares/upload');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validatePhongQuery,
  validateImageId,
  validateAddBody,
  validateUpdateBody,
  validateOrderBody,
} = require('../../validators/khachsan/hinhAnhPhongValidator');

const router = express.Router();
const hotelOnly = [verifyToken, requireRole('hotel')];
const uploadImages = createImageUpload('hinhanh_phong', 'hap').array('images', 10);
const uploadOne = createImageUpload('hinhanh_phong', 'hap').single('image');
const idParam = validateParam('id', validateImageId);

// Route cố định phải đặt trước route có `:id`
router.post('/upload', ...hotelOnly, uploadOne, Controller.upload);
router.put('/order', ...hotelOnly, validate(validateOrderBody), Controller.updateOrder);
router.get('/', ...hotelOnly, validateQuery(validatePhongQuery), Controller.getByPhong);
router.post('/', ...hotelOnly, uploadImages, validate(validateAddBody), Controller.addImages);
router.put('/:id', ...hotelOnly, idParam, validate(validateUpdateBody), Controller.update);
router.delete('/:id', ...hotelOnly, idParam, Controller.remove);

module.exports = router;
