// backend/src/routes/khachsan/maGiamGiaKhachSanRoutes.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const MaGiamGiaKhachSanController = require('../../controllers/khachsan/maGiamGiaKhachSanController');
const { verifyToken, requireRole } = require('../../middlewares/auth');

// Tái sử dụng thư mục upload vouchers
const uploadDir = path.join(__dirname, '../../../public/uploads/vouchers');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, 'voucher-ks-' + uniqueSuffix + ext);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: function (req, file, cb) {
    const filetypes = /jpeg|jpg|png|gif|webp/;
    if (filetypes.test(file.mimetype) && filetypes.test(path.extname(file.originalname).toLowerCase())) {
      return cb(null, true);
    }
    cb(new Error("Chỉ cho phép upload file ảnh!"));
  }
});

router.get('/', verifyToken, requireRole('hotel'), MaGiamGiaKhachSanController.getAll);
router.post('/', verifyToken, requireRole('hotel'), upload.single('image'), MaGiamGiaKhachSanController.create);
router.put('/:id', verifyToken, requireRole('hotel'), upload.single('image'), MaGiamGiaKhachSanController.update);
router.delete('/:id', verifyToken, requireRole('hotel'), MaGiamGiaKhachSanController.delete);

module.exports = router;