// src/routes/khachsan/phongRoutes.js
const express = require('express');
const Controller = require('../../controllers/khachsan/phongController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { createImageUpload } = require('../../middlewares/upload');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validatePhongId,
  validateKsMaParam,
  validateListQuery,
  validatePageQuery,
  validateBoLocQuery,
  validateCreateBody,
  validateUpdateBody,
  validateSubmitBody,
  validateBulkGiaQuery,
  validateBulkGiaBody,
  validateBulkTienNghiBody,
} = require('../../validators/khachsan/phongValidator');

const router = express.Router();
const hotelOnly = [verifyToken, requireRole('hotel')];
const uploadImage = createImageUpload('tiennghi_phong', 'tnp').single('image');
const idParam = validateParam('id', validatePhongId);

// Các route cố định phải đặt trước route có `:id`
router.get(
  '/bulk-gia/summary',
  ...hotelOnly,
  validateQuery(validateBulkGiaQuery),
  Controller.bulkGiaSummary
);
router.post('/bulk-gia', ...hotelOnly, validate(validateBulkGiaBody), Controller.bulkUpdateGia);
router.post(
  '/bulk-tien-nghi',
  ...hotelOnly,
  uploadImage,
  validate(validateBulkTienNghiBody),
  Controller.bulkUpdateTienNghi
);
router.post('/upload-image', ...hotelOnly, uploadImage, Controller.uploadImage);
router.get('/page', ...hotelOnly, validateQuery(validatePageQuery), Controller.getPage);
router.get(
  '/by-khachsan/:ksMa/bo-loc',
  verifyToken,
  requireRole('admin', 'hotel'),
  validateParam('ksMa', validateKsMaParam),
  validateQuery(validateBoLocQuery),
  Controller.getBoLoc
);
router.get(
  '/by-khachsan/:ksMa',
  verifyToken,
  requireRole('admin', 'hotel'),
  validateParam('ksMa', validateKsMaParam),
  validateQuery(validatePageQuery),
  Controller.getByKhachSan
);

// Phòng của khách sạn đang đăng nhập (BE-AUTH-10)
router.get('/thong-ke', ...hotelOnly, validateQuery(validateListQuery), Controller.getStats);
router.get('/thong-ke-khu', ...hotelOnly, Controller.getTreeStats);
router.get('/', ...hotelOnly, validateQuery(validateListQuery), Controller.getAll);
router.post('/', ...hotelOnly, validate(validateCreateBody), Controller.create);
router.get('/:id', ...hotelOnly, idParam, Controller.getById);
router.put('/:id', ...hotelOnly, idParam, validate(validateUpdateBody), Controller.update);
router.delete('/:id', ...hotelOnly, idParam, Controller.delete);
router.put(
  '/:id/submit',
  ...hotelOnly,
  idParam,
  validate(validateSubmitBody),
  Controller.submitForApproval
);

module.exports = router;
