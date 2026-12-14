// src/routes/san/kienNghiAdminRoutes.js
const express = require('express');
const KienNghiAdminController = require('../../controllers/san/kienNghiAdminController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const {
  createAttachmentUpload,
  assertAttachmentSizes,
  cleanupUploadedFiles,
} = require('../../middlewares/upload');
const { validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateKienNghiAdminId,
  validateKienNghiAdminListQuery,
  validateKienNghiAdminReply,
} = require('../../validators/san/kienNghiAdminValidator');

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

const idParam = validateParam('id', validateKienNghiAdminId);

router.use(verifyToken, requireRole('admin'));

router.get('/', validateQuery(validateKienNghiAdminListQuery), KienNghiAdminController.getPage);
// Đặt trước '/:id' để không bị hiểu là mã kiến nghị.
router.get('/chua-doc', KienNghiAdminController.getUnreadCount);
router.get('/:id', idParam, KienNghiAdminController.getById);
router.post(
  '/:id/tra-loi',
  idParam,
  uploadFields,
  assertAttachmentSizes(FOLDER),
  validateBody(validateKienNghiAdminReply),
  KienNghiAdminController.reply
);
router.patch('/:id/dong', idParam, KienNghiAdminController.close);

module.exports = router;
