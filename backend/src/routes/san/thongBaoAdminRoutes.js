// src/routes/san/thongBaoAdminRoutes.js
const express = require('express');
const ThongBaoAdminController = require('../../controllers/san/thongBaoAdminController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const {
  createAttachmentUpload,
  assertAttachmentSizes,
  cleanupUploadedFiles,
} = require('../../middlewares/upload');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateThongBaoId,
  validateThongBaoListQuery,
  validateThongBaoBody,
} = require('../../validators/san/thongBaoAdminValidator');

const router = express.Router();
const FOLDER = 'thongbao';

const upload = createAttachmentUpload(FOLDER, 'thongbao');
const uploadFields = upload.fields([
  { name: 'hinhAnh', maxCount: 5 },
  { name: 'tepDinhKem', maxCount: 5 },
]);

/** Validate body sau khi multer đọc xong; body sai thì xoá file vừa upload. */
const validateBody = (req, res, next) => {
  try {
    req.body = validateThongBaoBody(req.body);
    return next();
  } catch (error) {
    cleanupUploadedFiles(FOLDER, req);
    return next(error);
  }
};

const idParam = validateParam('id', validateThongBaoId);

router.use(verifyToken, requireRole('admin'));

router.get('/', validateQuery(validateThongBaoListQuery), ThongBaoAdminController.getPage);
router.get('/:id', idParam, ThongBaoAdminController.getById);
router.post(
  '/',
  uploadFields,
  assertAttachmentSizes(FOLDER),
  validateBody,
  ThongBaoAdminController.create
);
router.delete('/:id', idParam, ThongBaoAdminController.delete);

module.exports = router;
