// src/routes/khachsan/kienNghiKSRoutes.js
const express = require('express');
const KienNghiKSController = require('../../controllers/khachsan/kienNghiKSController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const {
  createAttachmentUpload,
  assertAttachmentSizes,
  cleanupUploadedFiles,
} = require('../../middlewares/upload');
const { validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateKienNghiKSId,
  validateKienNghiKSListQuery,
  validateKienNghiKSBody,
  validateKienNghiKSReply,
} = require('../../validators/khachsan/kienNghiKSValidator');

const router = express.Router();
const FOLDER = 'kiennghi';

const upload = createAttachmentUpload(FOLDER, 'kiennghi');
const uploadFields = upload.fields([
  { name: 'hinhAnh', maxCount: 5 },
  { name: 'tepDinhKem', maxCount: 5 },
]);

/** Validate body sau khi multer đọc xong; body sai thì xoá file vừa upload. */
const validateBody = (validator) => (req, res, next) => {
  try {
    req.body = validator(req.body);
    return next();
  } catch (error) {
    cleanupUploadedFiles(FOLDER, req);
    return next(error);
  }
};

const idParam = validateParam('id', validateKienNghiKSId);

router.use(verifyToken, requireRole('hotel'));

router.get('/', validateQuery(validateKienNghiKSListQuery), KienNghiKSController.getPage);
// Đặt trước '/:id' để không bị hiểu là mã kiến nghị.
router.get('/chua-doc', KienNghiKSController.getUnreadCount);
router.post(
  '/',
  uploadFields,
  assertAttachmentSizes(FOLDER),
  validateBody(validateKienNghiKSBody),
  KienNghiKSController.create
);
router.get('/:id', idParam, KienNghiKSController.getById);
router.put(
  '/:id',
  idParam,
  uploadFields,
  assertAttachmentSizes(FOLDER),
  validateBody(validateKienNghiKSBody),
  KienNghiKSController.update
);
router.delete('/:id', idParam, KienNghiKSController.remove);
router.post(
  '/:id/tra-loi',
  idParam,
  uploadFields,
  assertAttachmentSizes(FOLDER),
  validateBody(validateKienNghiKSReply),
  KienNghiKSController.reply
);

module.exports = router;
