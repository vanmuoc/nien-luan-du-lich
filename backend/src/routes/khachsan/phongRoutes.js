const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Controller = require('../../controllers/khachsan/phongController');

// Cấu hình thư mục lưu ảnh tiện nghi phòng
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

const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });
// ✅ THÊM ROUTE BULK UPDATE
router.post('/bulk-gia', Controller.bulkUpdateGia);
router.post('/bulk-tien-nghi', upload.single('image'), Controller.bulkUpdateTienNghi);
// Route upload 1 ảnh, trả về URL
router.post('/upload-image', upload.single('image'), (req, res) => {
  try {
    if (!req.file) throw new Error('Không có file nào được tải lên.');
    res.json({ url: `/uploads/tiennghi_phong/${req.file.filename}` });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Route lấy TẤT CẢ phòng (Phải đặt trước các route có :id)
router.get('/all', Controller.getAllRooms);

// Các route cũ
router.get('/', Controller.getAll);
router.post('/', Controller.create);
router.put('/:id', Controller.update);
router.delete('/:id', Controller.delete);
router.put('/:id/submit', Controller.submitForApproval);
router.get('/by-khachsan/:ksMa', Controller.getByKhachSan); // ✅ Thêm dòng này

module.exports = router;