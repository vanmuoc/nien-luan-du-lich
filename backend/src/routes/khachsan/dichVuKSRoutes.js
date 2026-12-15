// src/routes/khachsan/dichVuKSRoutes.js
const express = require('express');
const DichVuKSController = require('../../controllers/khachsan/dichVuKSController');
const DichVuKSHinhAnhController = require('../../controllers/khachsan/dichVuKSHinhAnhController');
const DichVuKSGiaController = require('../../controllers/khachsan/dichVuKSGiaController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { createImageUpload, attachUploadedFile } = require('../../middlewares/upload');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateDichVuKSId,
  validateDichVuKSListQuery,
  validateDichVuKSBody,
  validateDichVuKSCreateBody,
  validateDichVuKSTonQuery,
} = require('../../validators/khachsan/dichVuKSValidator');
const {
  validateDichVuKSHinhAnhId,
  validateDichVuKSHinhAnhBody,
} = require('../../validators/khachsan/dichVuKSHinhAnhValidator');
const {
  validateDichVuKSGiaId,
  validateDichVuKSGiaBody,
} = require('../../validators/khachsan/dichVuKSGiaValidator');

const router = express.Router();
const hotelOnly = [verifyToken, requireRole('hotel')];

const dvksParam = validateParam('id', validateDichVuKSId);
const hinhAnhParam = validateParam('hinhAnhId', validateDichVuKSHinhAnhId);
const giaParam = validateParam('giaId', validateDichVuKSGiaId);

const uploadImage = createImageUpload('dichvuks', 'dvks').single('hinhAnhFile');
const attachImage = attachUploadedFile('dichvuks', 'dvksha_link');

// Dịch vụ thuộc khách sạn đang đăng nhập (BE-AUTH-10)
router.get(
  '/page',
  ...hotelOnly,
  validateQuery(validateDichVuKSListQuery),
  DichVuKSController.getPage
);
router.get('/:id', ...hotelOnly, dvksParam, DichVuKSController.getById);

// Tồn theo ngày của dịch vụ (chỉ đọc) — UC-KH-DATPHONG-02
router.get(
  '/:id/ton',
  ...hotelOnly,
  dvksParam,
  validateQuery(validateDichVuKSTonQuery),
  DichVuKSController.getTon
);

router.post(
  '/',
  ...hotelOnly,
  validate(validateDichVuKSCreateBody),
  DichVuKSController.create
);
router.put(
  '/:id',
  ...hotelOnly,
  dvksParam,
  validate(validateDichVuKSBody),
  DichVuKSController.update
);
router.delete('/:id', ...hotelOnly, dvksParam, DichVuKSController.delete);

// Ảnh của dịch vụ: ảnh chính duy nhất, ảnh đầu tiên tự thành ảnh chính
router.get('/:id/hinh-anh', ...hotelOnly, dvksParam, DichVuKSHinhAnhController.list);
router.post(
  '/:id/hinh-anh',
  ...hotelOnly,
  dvksParam,
  uploadImage,
  attachImage,
  validate(validateDichVuKSHinhAnhBody),
  DichVuKSHinhAnhController.create
);
router.put(
  '/:id/hinh-anh/:hinhAnhId',
  ...hotelOnly,
  dvksParam,
  hinhAnhParam,
  uploadImage,
  attachImage,
  validate(validateDichVuKSHinhAnhBody),
  DichVuKSHinhAnhController.update
);
router.delete(
  '/:id/hinh-anh/:hinhAnhId',
  ...hotelOnly,
  dvksParam,
  hinhAnhParam,
  DichVuKSHinhAnhController.delete
);

// Bảng giá theo thời điểm: mốc mới nhất trước
router.get('/:id/gia', ...hotelOnly, dvksParam, DichVuKSGiaController.list);
router.post(
  '/:id/gia',
  ...hotelOnly,
  dvksParam,
  validate(validateDichVuKSGiaBody),
  DichVuKSGiaController.create
);
router.put(
  '/:id/gia/:giaId',
  ...hotelOnly,
  dvksParam,
  giaParam,
  validate(validateDichVuKSGiaBody),
  DichVuKSGiaController.update
);
router.delete('/:id/gia/:giaId', ...hotelOnly, dvksParam, giaParam, DichVuKSGiaController.delete);

module.exports = router;
