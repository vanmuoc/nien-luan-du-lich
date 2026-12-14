// src/routes/khachsan/tienNghiPhongRoutes.js
const express = require('express');
const TienNghiPhongController = require('../../controllers/khachsan/tienNghiPhongController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { createImageUpload } = require('../../middlewares/upload');
const { validate, validateQuery } = require('../../middlewares/validate');
const {
  validatePhongQuery,
  validateRemoveQuery,
  validateAddImageBody,
  validateBulkAddBody,
  validateBulkRoomsBody,
  validateSummaryQuery,
  validateAmenityOrder,
  validateImageOrder,
} = require('../../validators/khachsan/tienNghiPhongValidator');

const router = express.Router();
const hotelOnly = [verifyToken, requireRole('hotel')];
const uploadImages = createImageUpload('tiennghi_phong', 'tnp').array('images', 10);

// Tiện nghi thuộc phòng của khách sạn đang đăng nhập (BE-AUTH-10)
router.get('/summary', ...hotelOnly, validateQuery(validateSummaryQuery), TienNghiPhongController.getSummaryByRooms);
router.post('/bulk-rooms', ...hotelOnly, validate(validateBulkRoomsBody), TienNghiPhongController.bulkAddMany);
router.put('/order-amenity', ...hotelOnly, validate(validateAmenityOrder), TienNghiPhongController.updateAmenityOrder);
router.put('/order-image', ...hotelOnly, validate(validateImageOrder), TienNghiPhongController.updateImageOrder);
router.get('/', ...hotelOnly, validateQuery(validatePhongQuery), TienNghiPhongController.getByPhong);
router.post('/', ...hotelOnly, uploadImages, validate(validateAddImageBody), TienNghiPhongController.addImages);
router.post('/bulk', ...hotelOnly, validate(validateBulkAddBody), TienNghiPhongController.addMany);
router.delete('/', ...hotelOnly, validateQuery(validateRemoveQuery), TienNghiPhongController.removeTienNghi);

module.exports = router;
