// backend/src/routes/khachsan/danhMucDichVuKSRoutes.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const UPLOAD_DIR = path.join(__dirname, '../../../public/uploads/icons');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const uniqueName = `icon-${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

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

const Controller = require('../../controllers/khachsan/danhMucDichVuKSController');
const { verifyToken, requireRole } = require('../../middlewares/auth');

router.get('/', verifyToken, requireRole('hotel'), Controller.getAllDanhMucDichVuKS);
router.post('/', verifyToken, requireRole('hotel'), upload.single('iconFile'), Controller.createDanhMucDichVuKS);
router.put('/:id', verifyToken, requireRole('hotel'), upload.single('iconFile'), Controller.updateDanhMucDichVuKS);
router.delete('/:id', verifyToken, requireRole('hotel'), Controller.deleteDanhMucDichVuKS);

module.exports = router;