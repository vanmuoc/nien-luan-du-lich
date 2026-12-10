const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Controller = require('../../controllers/khachsan/tienNghiPhongController');
const { verifyToken, requireRole } = require('../../middlewares/auth');

const UPLOAD_DIR = path.join(__dirname, '../../../public/uploads/tiennghi_phong');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const uniqueName = `tnp-${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // Tăng lên 5MB cho thoải mái
  // BỎ HOÀN TOÀN fileFilter ĐỂ TRÁNH LỖI 400 (Body bị rỗng)
});
// ✅ Thêm 2 route này
router.put('/order-amenity', verifyToken, requireRole('hotel'), Controller.updateAmenityOrder);
router.put('/order-image', verifyToken, requireRole('hotel'), Controller.updateImageOrder);
router.get('/', verifyToken, requireRole('hotel'), Controller.getByPhong);
router.post('/', verifyToken, requireRole('hotel'), upload.array('images', 10), Controller.addImages);
router.delete('/', verifyToken, requireRole('hotel'), Controller.removeTienNghi);

module.exports = router;