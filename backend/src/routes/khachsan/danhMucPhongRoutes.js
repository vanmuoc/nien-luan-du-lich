// backend/src/routes/khachsan/danhMucPhongRoutes.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Đảm bảo thư mục upload tồn tại (tránh lỗi ENOENT lần đầu chạy)
const UPLOAD_DIR = path.join(__dirname, '../../../public/uploads/icons');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Cấu hình lưu file: public/uploads/icons/icon-{timestamp}-{random}.{ext}
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const uniqueName = `icon-${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

// Chỉ nhận file ảnh, tối đa 2MB
const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowedExt = /jpeg|jpg|png|gif|webp|svg/;
    const extOk = allowedExt.test(path.extname(file.originalname).toLowerCase());
    const mimeOk = allowedExt.test(file.mimetype);
    if (extOk && mimeOk) return cb(null, true);
    cb(new Error('Chỉ chấp nhận file ảnh (jpg, png, gif, webp, svg)'));
  },
});

const Controller = require('../../controllers/khachsan/danhMucPhongController');
const { verifyToken, requireRole } = require('../../middlewares/auth');

// Danh mục phòng
router.get('/', verifyToken, requireRole('hotel'), Controller.getAllDanhMucPhong);
router.post('/', verifyToken, requireRole('hotel'), upload.single('iconFile'), Controller.createDanhMucPhong);
router.put('/:id', verifyToken, requireRole('hotel'), upload.single('iconFile'), Controller.updateDanhMucPhong);
router.delete('/:id', verifyToken, requireRole('hotel'), Controller.deleteDanhMucPhong);

module.exports = router;